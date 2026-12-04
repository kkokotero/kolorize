/**
 * Internal color helpers used by the contrast, correction, and suggestions modules.
 *
 * @module internal/color
 */

import { Hct } from "../hct";
import { linearizeSrgbByte } from "../hct/color-science/srgb";
import type { RgbChannels } from "../hct/formats/types";
import { argbFromHex } from "./core/channels";
import type { ColorInput } from "./types";

/** Opaque white, used as the default backdrop for alpha compositing. */
export const WHITE_RGB: RgbChannels = { r: 255, g: 255, b: 255 };

/**
 * Resolves the public color input into an HCT instance.
 *
 * @param color - HCT instance or hexadecimal string.
 * @returns The corresponding HCT color.
 */
export const asHct = (color: ColorInput): Hct =>
	typeof color === "string" ? Hct.hex(color) : color;

/** Resolves the public color input into a packed ARGB integer. */
export const argbFromColor = (color: ColorInput): number =>
	typeof color === "string" ? argbFromHex(color) : color.toArgb();

/**
 * Clamps a numeric value into an inclusive interval.
 *
 * @param value - Input value.
 * @param minimum - Lower bound.
 * @param maximum - Upper bound.
 * @returns The clamped value.
 */
export const clamp = (
	value: number,
	minimum: number,
	maximum: number,
): number => Math.min(maximum, Math.max(minimum, value));

/**
 * Sorts a two-value range into ascending order.
 *
 * @param range - Two bounds in any order.
 * @returns The same bounds from lowest to highest.
 */
export const normalizeRange = (
	range: readonly [number, number],
): [number, number] => [
	Math.min(range[0], range[1]),
	Math.max(range[0], range[1]),
];

/**
 * Returns a stable, human-readable hex representation.
 *
 * Translucent colors include an alpha suffix; opaque colors use `#rrggbb`.
 *
 * @param color - Color to serialize.
 * @returns Hex string.
 */
export const toHex = (color: Hct): string => color.toString();

/**
 * Composites a color over an opaque backdrop.
 *
 * Alpha blending is performed in encoded sRGB space, matching the behavior of
 * CSS compositing. The backdrop is expected to be opaque; callers that need to
 * flatten a translucent backdrop should composite it over white first.
 *
 * @param color - Color to flatten.
 * @param backdrop - Opaque backdrop channels.
 * @returns Effective opaque sRGB channels.
 */
export const flattenRgb = (color: Hct, backdrop: RgbChannels): RgbChannels => {
	const source = color.rgb;
	if (color.alpha >= 1) {
		return source;
	}

	const alpha = clamp(color.alpha, 0, 1);
	const inverse = 1 - alpha;

	return {
		r: Math.round(source.r * alpha + backdrop.r * inverse),
		g: Math.round(source.g * alpha + backdrop.g * inverse),
		b: Math.round(source.b * alpha + backdrop.b * inverse),
	};
};

/**
 * Computes WCAG relative luminance from encoded sRGB channels.
 *
 * @param rgb - Encoded sRGB channels.
 * @returns Relative luminance in `[0, 1]`.
 */
export const luminanceFromRgb = (rgb: RgbChannels): number => {
	const red = linearizeSrgbByte(rgb.r);
	const green = linearizeSrgbByte(rgb.g);
	const blue = linearizeSrgbByte(rgb.b);

	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
