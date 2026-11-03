/**
 * RGB, RGBA, and ARGB unpacking helpers.
 *
 * @module formats/packed-rgb
 */

import type { ArgbChannels, RgbChannels, RgbaChannels } from "./types";

/**
 * Unpacks an unsigned 24-bit RGB value into a channel object.
 *
 * @param rgbValue - Packed integer in `0xRRGGBB` form.
 * @returns The red, green, and blue channels as bytes in `[0, 255]`.
 *
 * @example
 * ```ts
 * unpackRgb(0x336699); // { r: 51, g: 102, b: 153 }
 * ```
 */
export const unpackRgb = (rgbValue: number): RgbChannels => ({
	// Shift each channel into the low byte position, then mask off the rest.
	r: (rgbValue >> 16) & 0xff,
	g: (rgbValue >> 8) & 0xff,
	b: rgbValue & 0xff,
});

/**
 * Unpacks RGB channels and adds alpha encoded from 0 to 255.
 *
 * This matches the channel convention used by Android's packed ARGB integers,
 * where opacity is expressed as a byte rather than a fraction.
 *
 * @param rgbValue - Packed integer in `0xRRGGBB` form.
 * @param alpha - Normalized opacity in `[0, 1]`.
 * @returns An object whose `a` field is the rounded alpha byte, followed by the
 * RGB channels.
 */
export const unpackArgb = (rgbValue: number, alpha: number): ArgbChannels => ({
	a: Math.round(alpha * 255),
	...unpackRgb(rgbValue),
});

/**
 * Unpacks RGB channels and adds alpha rounded to three decimal places.
 *
 * Rounding keeps the textual representation compact and avoids exposing
 * floating-point noise produced by repeated conversions.
 *
 * @param rgbValue - Packed integer in `0xRRGGBB` form.
 * @param alpha - Normalized opacity in `[0, 1]`.
 * @returns An object with the RGB channels plus a rounded normalized alpha.
 */
export const unpackRgba = (rgbValue: number, alpha: number): RgbaChannels => ({
	...unpackRgb(rgbValue),
	a: Number(alpha.toFixed(3)),
});
