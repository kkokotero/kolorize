/**
 * Fixed CAM16 viewing conditions and derived constants.
 *
 * A single average-surround environment is used so that HCT coordinates are
 * reproducible across devices and across conversions.
 *
 * @module color-science/viewing-conditions
 */

import {
	M16_INVERSE_MATRIX,
	M16_MATRIX,
	multiplyMatrices,
	multiplyMatrixVector,
	XYZ_TO_SRGB_MATRIX,
} from "./matrix";
import { lightnessToLuminanceY } from "./srgb";
import type { RGBTuple } from "./types";

/**
 * CAM16 viewing parameters and derived constants for the default environment.
 *
 * HCT uses a single, fixed set of viewing conditions so that color coordinates
 * are reproducible across devices. The defaults model an average surround
 * viewing a reference white at CIE L* 50 on a mid-gray background:
 *
 * - `whitePointY` is the relative luminance of that reference white.
 * - The adapting luminance is derived from the `200 / π` scaling convention.
 * - The surround is "average" (`Cc = 0.69`) with a partial chromatic adaptation
 *   factor `D` computed from the adapting luminance.
 *
 * All exported constants are computed once at module load and reused by the
 * forward and inverse CAM16 transforms.
 */
export namespace CAM16_VIEWING_CONDITIONS {
	/** Relative luminance of the reference background at CIE L* 50. */
	export const whitePointY = lightnessToLuminanceY(50);

	/** Luminance of the adapting field, in CAM16 units. */
	export const adaptingLuminance = (200 / Math.PI) * whitePointY;

	/** Background-induced hue compression factor. */
	export const backgroundFactorZ = 1.48 + Math.sqrt(whitePointY);

	/** Background normalization applied to the achromatic response. */
	export const backgroundNbb = 0.725 / whitePointY ** 0.2;

	/** Average-surround coefficient. */
	export const surroundCc = 0.69;

	/** Degree of chromatic adaptation for the adapting luminance. */
	export const degreeOfAdaptationD =
		1 - Math.exp((-adaptingLuminance - 42) / 92) / 3.6;

	/** Intermediate factor used to derive the base nonlinear response. */
	const k4 = (1 / (5 * adaptingLuminance + 1)) ** 4;

	/** CAM16 base adaptation response. */
	export const baseFl =
		k4 * adaptingLuminance +
		0.1 * (1 - k4) ** 2 * Math.cbrt(5 * adaptingLuminance);

	/**
	 * Reference white point transformed into CAM16 cone-response space.
	 *
	 * The XYZ values use the D65 white point scaled to `Y = 100`.
	 */
	export const whitePointXYZ = multiplyMatrixVector(
		M16_MATRIX,
		[95.047, 100, 108.883],
	);

	/**
	 * Per-cone chromatic adaptation multipliers.
	 *
	 * These factors implement the incomplete adaptation described by `D`,
	 * blending the adapted and unadapted cone responses.
	 */
	export const degreeOfAdaptationVector = whitePointXYZ.map(
		(value) => (degreeOfAdaptationD * 100) / value + 1 - degreeOfAdaptationD,
	) as RGBTuple;

	/**
	 * Applies the signed nonlinear response function used by CAM16.
	 *
	 * The response preserves the sign of the input so that out-of-gamut cone
	 * values can be inverted later without losing direction.
	 *
	 * @param value - Adapted cone response. May be negative.
	 * @returns The signed compressed response.
	 */
	export function nonlinearResponse(value: number): number {
		// Evaluate the response on the magnitude, then restore the sign.
		const response = ((baseFl * Math.abs(value)) / 100) ** 0.42;
		const sign = value < 0 ? -1 : 1;

		// Restore the original sign after evaluating the response magnitude.
		return (sign * 400 * response) / (response + 27.13);
	}

	/** Achromatic response of the adapted reference white point. */
	export const whitePointAW =
		((40 * nonlinearResponse(degreeOfAdaptationVector[0] * whitePointXYZ[0]) +
			20 * nonlinearResponse(degreeOfAdaptationVector[1] * whitePointXYZ[1]) +
			nonlinearResponse(degreeOfAdaptationVector[2] * whitePointXYZ[2])) /
			20) *
		backgroundNbb;

	/** Chroma normalization factor derived from the reference white. */
	export const chromaFactorKC = (1.64 - 0.29 ** whitePointY) ** 0.73;

	/** Scaling constant converting the radial response into CAM16 chroma. */
	export const constantP1 = (50000 / 13) * backgroundNbb;

	/**
	 * Combined transform from adapted cone responses to linear sRGB.
	 *
	 * The matrix composes the XYZ-to-sRGB conversion with the inverse CAM16
	 * matrix and folds in the adaptation multipliers, so the inverse transform
	 * can go straight from cone responses to linear RGB.
	 */
	export const combinedConeRgbMatrix = multiplyMatrices(
		XYZ_TO_SRGB_MATRIX,
		M16_INVERSE_MATRIX,
	).map((row) =>
		row.map((value, index) => value / (100 * degreeOfAdaptationVector[index]!)),
	);
}
