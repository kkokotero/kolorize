/**
 * Chroma and lightness solver for the sRGB gamut.
 *
 * Combines the analytic boundary search with a bisection fallback so HCT
 * colors can be rendered with the largest chroma that fits at a given tone.
 *
 * @module gamut/solver
 */

import {
	createCam16HueFactors,
	type Cam16HueFactors,
} from "../color-science/cam16";
import { gammaCompressSrgbChannel } from "../color-science/srgb";
import type { RGBTuple } from "../color-science/types";
import { solveGamutBoundary } from "./geometry";
import { fitLightnessForY, isBufferInGamut } from "./lightness";

/**
 * Reusable scratch space for linear RGB calculations.
 *
 * The buffer is shared by module-level helpers to avoid allocating a new
 * three-element array for every conversion. Callers that need to retain the
 * values must copy them before invoking another function that uses it.
 */
export const TEMP_RGB_BUFFER: RGBTuple = [0, 0, 0];

/**
 * Chroma difference below which a gamut correction is treated as rounding
 * noise. In that case the requested chroma is preserved instead of being
 * replaced by the slightly smaller in-gamut value.
 */
const CHROMA_ROUNDING_TOLERANCE = 0.05;

/**
 * Solves chroma and CAM16 lightness while keeping the result within sRGB.
 *
 * The function first tries the requested chroma at the requested tone. If that
 * color falls inside the sRGB gamut, it is returned unchanged. Otherwise the
 * maximum in-gamut chroma is located analytically through the gamut boundary
 * geometry, with a bisection fallback for numerical edge cases.
 *
 * When the analytic solution is used, the linear RGB values for the boundary
 * point are written into `buffer` and a packed byte value is returned so the
 * caller can skip a second inverse transform.
 *
 * @param hue - Hue angle in degrees.
 * @param chroma - Requested CAM16 chroma.
 * @param targetY - Target relative luminance derived from the tone.
 * @param buffer - Scratch buffer receiving linear RGB values. It is filled on
 * every path except the near-gray fast path, which returns a packed gray value
 * without touching the buffer.
 * @returns The in-gamut chroma, the matching CAM16 lightness, and, when the
 * analytic path was taken, the packed RGB value for the boundary point.
 */
export const resolveChromaAndTone = (
	hue: number,
	chroma: number,
	targetY: number,
	buffer: RGBTuple,
): { chroma: number; lightnessJ: number; rgbValue?: number } => {
	// Near-gray colors have no meaningful chroma search and can be rendered
	// directly from the target luminance.
	if (chroma < 0.0001) {
		const gray = gammaCompressSrgbChannel(targetY);
		return {
			chroma: 0,
			// Gray colors have a fixed relationship between Y and J.
			lightnessJ: Math.sqrt(targetY * 100) * 11,
			rgbValue: (gray << 16) | (gray << 8) | gray,
		};
	}

	// Hue-only factors are reused by every inverse transform below.
	const hueFactors: Cam16HueFactors = createCam16HueFactors(hue);

	// First attempt: keep the requested chroma and fit lightness to the tone.
	const initialLightnessJ = fitLightnessForY(
		hue,
		chroma,
		targetY,
		buffer,
		hueFactors,
	);

	// Fast path: the requested color already fits inside sRGB.
	if (isBufferInGamut(buffer)) {
		return { chroma, lightnessJ: initialLightnessJ };
	}

	// Analytic path: intersect the target luminance plane with the gamut
	// boundary to find the maximum chroma available at this hue.
	const resolvedChroma = solveGamutBoundary(hue, targetY, buffer);
	if (resolvedChroma !== undefined) {
		const red = gammaCompressSrgbChannel(buffer[0]);
		const green = gammaCompressSrgbChannel(buffer[1]);
		const blue = gammaCompressSrgbChannel(buffer[2]);

		return {
			// Preserve the requested chroma when clipping only corrects a
			// sub-byte rounding error introduced by the boundary search.
			chroma:
				chroma - resolvedChroma < CHROMA_ROUNDING_TOLERANCE
					? chroma
					: resolvedChroma,
			lightnessJ: initialLightnessJ,
			rgbValue: (red << 16) | (green << 8) | blue,
		};
	}

	// Fallback path: bisect chroma between gray and the requested value until
	// the inverse transform lands inside the gamut. Eight steps are enough for
	// 8-bit output precision.
	let low = 0;
	let high = chroma;
	for (let iteration = 0; iteration < 8; iteration++) {
		const midpoint = (low + high) / 2;

		// A reduced iteration count keeps each bisection step cheap; the final
		// lightness fit below uses the full precision.
		fitLightnessForY(hue, midpoint, targetY, buffer, hueFactors, 2);
		if (isBufferInGamut(buffer)) low = midpoint;
		else high = midpoint;
	}

	// Recompute the buffer with the largest known in-gamut chroma so callers
	// can read its linear RGB values directly.
	const lightnessJ = fitLightnessForY(hue, low, targetY, buffer, hueFactors);
	return { chroma: low, lightnessJ };
};
