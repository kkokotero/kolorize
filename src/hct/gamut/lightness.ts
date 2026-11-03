/**
 * Lightness fitting and gamut membership tests.
 *
 * @module gamut/lightness
 */

import {
	createCam16HueFactors,
	inverseCam16ToBuffer,
	type Cam16HueFactors,
} from "../color-science/cam16";
import type { RGBTuple } from "../color-science/types";

/**
 * Calculates relative luminance from linear-light sRGB channels.
 *
 * The weights are the standard Rec. 709 / sRGB luminance coefficients.
 *
 * @param buffer - Linear-light RGB channels.
 * @returns Relative luminance in `[0, 1]` for in-gamut colors.
 */
const calculateLuminanceY = (buffer: RGBTuple): number =>
	0.2126 * buffer[0] + 0.7152 * buffer[1] + 0.0722 * buffer[2];

/**
 * Checks whether linear RGB channels fall within the tolerated sRGB bounds.
 *
 * Linear RGB values can overshoot `1` by a tiny amount due to floating-point
 * error in the matrix transforms, so the upper bound allows a small margin
 * before declaring a color out of gamut.
 *
 * @param buffer - Linear-light RGB channels.
 * @returns `true` when every channel lies in `[0, 1]` within tolerance.
 */
export const isBufferInGamut = (buffer: RGBTuple): boolean =>
	buffer[0] >= 0 &&
	buffer[0] <= 1.0001 &&
	buffer[1] >= 0 &&
	buffer[1] <= 1.0001 &&
	buffer[2] >= 0 &&
	buffer[2] <= 1.0001;

/**
 * Finds the CAM16 lightness `J` whose inverse transform matches `targetY`.
 *
 * The relationship between lightness and luminance is monotonic but nonlinear,
 * so a short Newton iteration converges quickly. The initial guess comes from
 * the gray-axis approximation `J ≈ 11 * sqrt(Y * 100)`.
 *
 * The buffer is always populated with the linear RGB values for the returned
 * lightness, which lets callers test gamut membership immediately.
 *
 * @param hue - Hue angle in degrees.
 * @param chroma - CAM16 chroma to use during the inverse transform.
 * @param targetY - Desired relative luminance.
 * @param buffer - Scratch buffer receiving linear RGB values.
 * @param hueFactors - Optional precomputed hue-dependent factors.
 * @param maxIterations - Maximum number of Newton iterations. Defaults to
 * five, which is enough for the step to converge for representable colors.
 * @returns The fitted CAM16 lightness `J`.
 */
export const fitLightnessForY = (
	hue: number,
	chroma: number,
	targetY: number,
	buffer: RGBTuple,
	hueFactors: Cam16HueFactors = createCam16HueFactors(hue),
	maxIterations = 5,
): number => {
	// Start from the analytic gray-axis approximation, clamped to valid J.
	let lightnessJ = Math.min(100, Math.sqrt(targetY * 100) * 11);

	// Newton's method uses the local luminance slope to refine the estimate.
	for (let iteration = 0; iteration < maxIterations; iteration++) {
		inverseCam16ToBuffer(lightnessJ, chroma, hue, buffer, hueFactors);
		const calculatedY = calculateLuminanceY(buffer);

		// Stop once the luminance matches within 1e-8 or the transform collapses
		// to black, where the derivative is not usable.
		if (Math.abs(calculatedY - targetY) <= 1e-8 || calculatedY <= 0) {
			return lightnessJ;
		}

		// For fixed chroma, luminance scales with J^2, so the derivative can be
		// approximated analytically and updated in a single step.
		const nextLightnessJ =
			lightnessJ - ((calculatedY - targetY) * lightnessJ) / (2 * calculatedY);
		if (
			!Number.isFinite(nextLightnessJ) ||
			nextLightnessJ < 0 ||
			nextLightnessJ > 100
		) {
			// Clamp an out-of-range step and stop rather than oscillating.
			lightnessJ = Math.min(100, Math.max(0, nextLightnessJ));
			break;
		}
		lightnessJ = nextLightnessJ;
	}

	// Ensure the buffer reflects the final lightness even if the loop ended
	// because of the iteration limit or a clamped step.
	inverseCam16ToBuffer(lightnessJ, chroma, hue, buffer, hueFactors);
	return lightnessJ;
};
