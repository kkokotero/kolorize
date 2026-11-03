/**
 * WCAG relative luminance and contrast ratio calculations.
 *
 * @module contrast/ratio
 */

import {
	asHct,
	flattenRgb,
	luminanceFromRgb,
	WHITE_RGB,
} from "../internal/color";
import type { ColorInput } from "../internal/types";
import type { ContrastOptions } from "./types";

/**
 * Computes the WCAG relative luminance of a color.
 *
 * Translucent colors are composited over the backdrop before measurement.
 *
 * @param color - Color to measure.
 * @param backdrop - Opaque fallback. Defaults to white.
 * @returns Relative luminance in `[0, 1]`.
 *
 * @example
 * ```ts
 * getRelativeLuminance("#ffffff"); // 1
 * getRelativeLuminance("#000000"); // 0
 * ```
 */
export const getRelativeLuminance = (
	color: ColorInput,
	backdrop: ColorInput = "#ffffff",
): number => {
	const backdropRgb = flattenRgb(asHct(backdrop), WHITE_RGB);
	const rgb = flattenRgb(asHct(color), backdropRgb);
	return luminanceFromRgb(rgb);
};

/**
 * Computes the WCAG contrast ratio between two colors.
 *
 * The ratio is symmetric: swapping foreground and background produces the same
 * number. Foreground alpha is composited over the background, and background
 * alpha is composited over {@link ContrastOptions.backdrop}.
 *
 * @param foreground - Foreground color.
 * @param background - Background color.
 * @param options - Optional backdrop for translucent colors.
 * @returns Contrast ratio in `[1, 21]`.
 *
 * @example
 * ```ts
 * getContrastRatio("#000000", "#ffffff"); // 21
 * ```
 */
export const getContrastRatio = (
	foreground: ColorInput,
	background: ColorInput,
	options: ContrastOptions = {},
): number => {
	const backdropRgb = flattenRgb(
		asHct(options.backdrop ?? "#ffffff"),
		WHITE_RGB,
	);
	const backgroundRgb = flattenRgb(asHct(background), backdropRgb);
	const foregroundRgb = flattenRgb(asHct(foreground), backgroundRgb);

	const foregroundLuminance = luminanceFromRgb(foregroundRgb);
	const backgroundLuminance = luminanceFromRgb(backgroundRgb);
	const lighter = Math.max(foregroundLuminance, backgroundLuminance);
	const darker = Math.min(foregroundLuminance, backgroundLuminance);

	return (lighter + 0.05) / (darker + 0.05);
};
