/**
 * HCT-to-sRGB rendering pipeline.
 *
 * Converts HCT coordinates into a packed RGB integer by resolving the sRGB
 * gamut, inverting CAM16, and gamma compressing the resulting channels.
 *
 * @module rendering
 */

import { inverseCam16ToBuffer } from "./color-science/cam16";
import {
	gammaCompressSrgbChannel,
	lightnessToLuminanceY,
	linearizeSrgbChannel,
} from "./color-science/srgb";
import type { RGBTuple } from "./color-science/types";
import { resolveChromaAndTone, TEMP_RGB_BUFFER } from "./gamut/solver";
import { solveHctToArgb } from "../internal/core/hct/material-solver";

/**
 * Computes a packed 24-bit RGB value from HCT coordinates.
 *
 * The function performs the full inverse pipeline: it maps tone (CIE L*) to
 * relative luminance, resolves the requested chroma against the sRGB gamut,
 * converts CAM16 coordinates back to linear-light sRGB, and finally gamma
 * compresses the channels into bytes.
 *
 * An already solved CAM16 lightness (`lightnessJ`) can be supplied to skip the
 * gamut search. This is used when a color was created from a source RGB value
 * or when the solver has already produced the final lightness.
 *
 * @param hue - Hue angle in degrees.
 * @param chroma - Requested CAM16 chroma. Values outside the sRGB gamut are
 * reduced automatically.
 * @param tone - CIE L* tone on a scale from 0 to 100. Values are clamped.
 * @param lightnessJ - Optional precomputed CAM16 lightness to reuse.
 * @param buffer - Reusable linear-light RGB scratch buffer. Defaults to the
 * shared module buffer.
 * @returns A packed unsigned 24-bit RGB integer in `0xRRGGBB` form.
 */
export const renderHctRgb = (
	hue: number,
	chroma: number,
	tone: number,
	lightnessJ?: number,
	buffer: RGBTuple = TEMP_RGB_BUFFER,
): number => {
	// Guard against callers that bypass `Hct.from` and pass raw tone values.
	const clampedTone = Math.min(100, Math.max(0, tone));

	if (lightnessJ === undefined) {
		const argb = solveHctToArgb(hue, chroma, clampedTone);
		buffer[0] = linearizeSrgbChannel((argb >> 16) & 255);
		buffer[1] = linearizeSrgbChannel((argb >> 8) & 255);
		buffer[2] = linearizeSrgbChannel(argb & 255);
		return argb & 0xffffff;
	}

	if (clampedTone === 0 || clampedTone === 100) {
		// Pure black and pure white need no CAM16 round trip: linear RGB is
		// already fully determined by the endpoint.
		buffer.fill(clampedTone === 0 ? 0 : 1);
	} else if (lightnessJ !== undefined) {
		// A solved lightness means the chroma is already known to fit.
		inverseCam16ToBuffer(lightnessJ, chroma, hue, buffer);
	} else {
		// Resolve chroma and lightness together, then run the inverse transform
		// with the values that actually fit inside the sRGB gamut.
		const resolved = resolveChromaAndTone(
			hue,
			chroma,
			lightnessToLuminanceY(clampedTone),
			buffer,
		);

		// The gamut boundary path already produced the exact packed value for
		// the target tone, so reuse it instead of running a second inverse
		// transform with a lightness fitted for the requested chroma.
		if (resolved.rgbValue !== undefined) {
			return resolved.rgbValue;
		}

		inverseCam16ToBuffer(resolved.lightnessJ, resolved.chroma, hue, buffer);
	}

	// Encode each linear-light channel and pack the bytes so every format
	// getter can reuse the same integer representation.
	const red = gammaCompressSrgbChannel(buffer[0]);
	const green = gammaCompressSrgbChannel(buffer[1]);
	const blue = gammaCompressSrgbChannel(buffer[2]);
	return (red << 16) | (green << 8) | blue;
};
