/**
 * sRGB transfer functions, relative luminance, tone conversion and alpha
 * compositing.
 *
 * @module internal/core/channels/srgb
 */

import {
	EPSILON,
	KAPPA,
	LUMA_B,
	LUMA_G,
	LUMA_R,
	SRGB_GAMMA,
} from "../constants";
import { alphaFromArgb, clamp, OPAQUE_WHITE } from "./argb";

/**
 * Converts an encoded sRGB channel to linear light using the piecewise
 * transfer curve with a linear toe near black.
 *
 * @param value - Encoded channel, normally in `[0, 255]`.
 * @returns Linear-light value in `[0, 1]`.
 */
export function linearizeChannel(value: number): number {
	const normalized = value / 255;
	return normalized <= 0.04045
		? normalized / 12.92
		: ((normalized + 0.055) / 1.055) ** 2.4;
}

// A 256-entry lookup table is built once on module load so later conversions
// are a single array access instead of a power function.
const LINEAR_TABLE = new Float64Array(256);
for (let byte = 0; byte < 256; byte++) {
	LINEAR_TABLE[byte] = linearizeChannel(byte);
}

/**
 * Linear-light value of an encoded 8-bit sRGB channel via the lookup table.
 *
 * @param byte - Encoded channel in `[0, 255]`.
 * @returns Linear-light value in `[0, 1]`.
 */
export function linearizeByte(byte: number): number {
	return LINEAR_TABLE[byte]!;
}

/**
 * Converts a linear-light channel to a rounded encoded 8-bit sRGB channel.
 *
 * @param linear - Linear-light value, clamped to `[0, 1]`.
 * @returns Encoded byte in `[0, 255]`.
 */
export function gammaCompress(linear: number): number {
	const clamped = clamp(linear, 0, 1);
	const encoded =
		clamped <= 0.0031308
			? 12.92 * clamped
			: 1.055 * clamped ** SRGB_GAMMA - 0.055;
	return Math.round(255 * encoded);
}

/**
 * Relative luminance of linear-light sRGB channels using Rec. 709 weights.
 *
 * @param red - Linear red channel.
 * @param green - Linear green channel.
 * @param blue - Linear blue channel.
 * @returns Relative luminance in `[0, 1]` for in-gamut colors.
 */
export function luminanceFromLinear(
	red: number,
	green: number,
	blue: number,
): number {
	return LUMA_R * red + LUMA_G * green + LUMA_B * blue;
}

/**
 * Converts relative luminance to a CIE L* tone.
 *
 * @param y - Relative luminance in `[0, 1]`.
 * @returns CIE L* lightness in `[0, 100]`.
 */
export function toneFromLuminance(y: number): number {
	const f = y > EPSILON ? y ** (1 / 3) : (KAPPA * y + 16) / 116;
	return 116 * f - 16;
}

/**
 * Converts a CIE L* tone to relative luminance.
 *
 * @param tone - CIE L* lightness in `[0, 100]`.
 * @returns Relative luminance in `[0, 1]`.
 */
export function luminanceFromTone(tone: number): number {
	const f = (tone + 16) / 116;
	const cube = f * f * f;
	return cube > EPSILON ? cube : (116 * f - 16) / KAPPA;
}

/**
 * Flattens a translucent color over an opaque backdrop in encoded sRGB,
 * matching CSS compositing.
 *
 * @param argb - Translucent or opaque color.
 * @param backdropArgb - Opaque backdrop color.
 * @returns Packed opaque RGB channels (alpha byte is zero).
 */
export function flattenArgb(argb: number, backdropArgb: number): number {
	const alpha = alphaFromArgb(argb);
	const source = argb & 0xffffff;
	if (alpha >= 1) return source;
	const inverse = 1 - alpha;
	const backdrop = backdropArgb & 0xffffff;
	const red = Math.round(
		((source >> 16) & 255) * alpha + ((backdrop >> 16) & 255) * inverse,
	);
	const green = Math.round(
		((source >> 8) & 255) * alpha + ((backdrop >> 8) & 255) * inverse,
	);
	const blue = Math.round((source & 255) * alpha + (backdrop & 255) * inverse);
	return ((red & 255) << 16) | ((green & 255) << 8) | (blue & 255);
}

/**
 * WCAG relative luminance of a color composited over an opaque backdrop.
 *
 * @param argb - Color to measure.
 * @param backdropArgb - Opaque backdrop, defaults to opaque white.
 * @returns Relative luminance in `[0, 1]`.
 */
export function relativeLuminanceFromArgb(
	argb: number,
	backdropArgb = OPAQUE_WHITE,
): number {
	// Fast path: opaque color — no compositing needed.
	if (alphaFromArgb(argb) >= 1) {
		return luminanceFromLinear(
			linearizeByte((argb >> 16) & 255),
			linearizeByte((argb >> 8) & 255),
			linearizeByte(argb & 255),
		);
	}
	const rgb = flattenArgb(argb, backdropArgb);
	return luminanceFromLinear(
		linearizeByte((rgb >> 16) & 255),
		linearizeByte((rgb >> 8) & 255),
		linearizeByte(rgb & 255),
	);
}
