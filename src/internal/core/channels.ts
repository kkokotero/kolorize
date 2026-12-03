/**
 * Scalar sRGB / ARGB primitives.
 *
 * Every exported function returns exactly one number (or one string for the
 * hex formatters) and has no observable state. Colors are represented as packed
 * ARGB integers `0xAARRGGBB`; alpha is normalized to `[0, 1]` in the public
 * API and encoded as the high byte of the packed value.
 *
 * @module internal/core/channels
 */

import {
	EPSILON,
	KAPPA,
	LUMA_B,
	LUMA_G,
	LUMA_R,
	SRGB_GAMMA,
} from "./constants";

/** Opaque white as packed ARGB (`0xffffffff`). */
export const OPAQUE_WHITE = 0xffffffff;

/** Opaque black as packed ARGB (`0xff000000`). */
export const OPAQUE_BLACK = 0xff000000;

/**
 * Clamps a number to an inclusive interval.
 *
 * @param value - Value to clamp.
 * @param minimum - Lower bound.
 * @param maximum - Upper bound.
 * @returns `value` constrained to `[minimum, maximum]`.
 */
export function clamp(value: number, minimum: number, maximum: number): number {
	return Math.min(maximum, Math.max(minimum, value));
}

/**
 * Builds a packed ARGB integer from 8-bit channels and normalized alpha.
 *
 * Channels are rounded and clamped to `[0, 255]`; alpha is rounded and clamped
 * to `[0, 1]` before being encoded as the high byte.
 *
 * @param red - Red channel, typically in `[0, 255]`.
 * @param green - Green channel, typically in `[0, 255]`.
 * @param blue - Blue channel, typically in `[0, 255]`.
 * @param alpha - Opacity in `[0, 1]`. Defaults to `1`.
 * @returns Packed ARGB integer.
 *
 * @example
 * ```ts
 * argbFromRgb(11, 224, 125); // 0xff0be07d
 * ```
 */
export function argbFromRgb(
	red: number,
	green: number,
	blue: number,
	alpha = 1,
): number {
	const r = clamp(Math.round(red), 0, 255);
	const g = clamp(Math.round(green), 0, 255);
	const b = clamp(Math.round(blue), 0, 255);
	return (
		((clamp(Math.round(alpha * 255), 0, 255) & 255) << 24) |
		((r & 255) << 16) |
		((g & 255) << 8) |
		(b & 255)
	);
}

/**
 * Red byte of a packed ARGB color.
 *
 * @param argb - Packed ARGB integer.
 * @returns Red channel in `[0, 255]`.
 */
export function redFromArgb(argb: number): number {
	return (argb >> 16) & 255;
}

/**
 * Green byte of a packed ARGB color.
 *
 * @param argb - Packed ARGB integer.
 * @returns Green channel in `[0, 255]`.
 */
export function greenFromArgb(argb: number): number {
	return (argb >> 8) & 255;
}

/**
 * Blue byte of a packed ARGB color.
 *
 * @param argb - Packed ARGB integer.
 * @returns Blue channel in `[0, 255]`.
 */
export function blueFromArgb(argb: number): number {
	return argb & 255;
}

/**
 * Normalized alpha of a packed ARGB color.
 *
 * @param argb - Packed ARGB integer.
 * @returns Opacity in `[0, 1]`.
 */
export function alphaFromArgb(argb: number): number {
	return ((argb >>> 24) & 255) / 255;
}

/**
 * Parses a CSS hexadecimal color into packed ARGB.
 *
 * Accepts `#rgb`, `#rgba`, `#rrggbb` and `#rrggbbaa`, with or without the
 * leading `#`. Short forms are expanded by duplicating each nibble.
 *
 * @param hex - Hexadecimal color string.
 * @returns Packed ARGB integer.
 *
 * @example
 * ```ts
 * argbFromHex("#0be07d"); // 0xff0be07d
 * argbFromHex("#0f8c");   // alpha 0xcc
 * ```
 */
export function argbFromHex(hex: string): number {
	let text = hex.replace("#", "");
	if (text.length < 6) {
		let expanded = "";
		for (let i = 0; i < text.length; i++) {
			const character = text[i]!;
			expanded += character + character;
		}
		text = expanded;
	}
	const red = parseInt(text.slice(0, 2), 16);
	const green = parseInt(text.slice(2, 4), 16);
	const blue = parseInt(text.slice(4, 6), 16);
	const alpha = text.length > 6 ? parseInt(text.slice(6, 8), 16) / 255 : 1;
	return argbFromRgb(red, green, blue, alpha);
}

/**
 * Formats packed RGB as an opaque lowercase hex string.
 *
 * @param argb - Packed ARGB integer; the alpha byte is ignored.
 * @returns A `#rrggbb` string.
 */
export function hexFromArgb(argb: number): string {
	return `#${((1 << 24) | (argb & 0xffffff)).toString(16).slice(1)}`;
}

/**
 * Formats packed ARGB as a lowercase hex string including alpha.
 *
 * @param argb - Packed ARGB integer.
 * @returns A `#rrggbbaa` string.
 */
export function hexaFromArgb(argb: number): string {
	const alpha = Math.round(alphaFromArgb(argb) * 255) | 256;
	return `${hexFromArgb(argb)}${alpha.toString(16).slice(1)}`;
}

/**
 * Converts an encoded sRGB channel to linear light.
 *
 * Uses the piecewise sRGB transfer curve with a linear toe near black.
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
 * @param linear - Linear-light value. Values outside `[0, 1]` are clamped.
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
 * @param backdropArgb - Opaque backdrop for translucent colors. Defaults to
 * opaque white.
 * @returns Relative luminance in `[0, 1]`.
 */
export function relativeLuminanceFromArgb(
	argb: number,
	backdropArgb = OPAQUE_WHITE,
): number {
	const rgb = flattenArgb(argb, backdropArgb);
	return luminanceFromLinear(
		linearizeByte((rgb >> 16) & 255),
		linearizeByte((rgb >> 8) & 255),
		linearizeByte(rgb & 255),
	);
}
