/**
 * Packed ARGB integer helpers and hexadecimal formatting.
 *
 * Colors are represented as `0xAARRGGBB` integers. Alpha is normalized to
 * `[0, 1]` at the API boundary and encoded in the high byte.
 *
 * @module internal/core/channels/argb
 */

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
 * @param red - Red channel, typically in `[0, 255]`.
 * @param green - Green channel, typically in `[0, 255]`.
 * @param blue - Blue channel, typically in `[0, 255]`.
 * @param alpha - Opacity in `[0, 1]`. Defaults to `1`.
 * @returns Packed ARGB integer.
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
 */
export function argbFromHex(hex: string): number {
	const hasHash = hex.charCodeAt(0) === 35; // '#'
	const start = hasHash ? 1 : 0;
	const length = hex.length - start;

	// Fast path: `#rrggbb` or `rrggbb` (7 or 6 chars) — the most common case.
	if (length === 6) {
		const red = parseInt(hex.slice(start, start + 2), 16);
		const green = parseInt(hex.slice(start + 2, start + 4), 16);
		const blue = parseInt(hex.slice(start + 4, start + 6), 16);
		return argbFromRgb(red, green, blue, 1);
	}

	let text = hex.slice(start);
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
