/**
 * WCAG relative luminance and contrast ratio calculations.
 *
 * The public functions keep accepting the original `ColorInput` union while
 * delegating every numeric operation to the scalar core. A default backdrop is
 * represented by a packed constant instead of being re-parsed on each call.
 *
 * @module contrast/ratio
 */

import { argbFromColor } from "../internal/color";
import {
	OPAQUE_WHITE,
	relativeLuminanceFromArgb,
} from "../internal/core/channels";
import { contrastRatioFromArgb } from "../internal/core/contrast";
import type { ColorInput } from "../internal/types";
import type { ContrastOptions } from "./types";

/**
 * Computes the WCAG relative luminance of a color.
 *
 * Translucent colors are composited over the backdrop before measurement.
 *
 * @param color - Color to measure, as an `Hct` instance or hex string.
 * @param backdrop - Opaque fallback for translucent colors. Defaults to white.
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
): number =>
	relativeLuminanceFromArgb(argbFromColor(color), argbFromColor(backdrop));

/**
 * Computes the WCAG contrast ratio between two colors.
 *
 * The upper color is composited over the under color, and under alpha is
 * composited over the configured backdrop. For opaque colors the result is
 * symmetric and no backdrop work is performed.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param options - Optional backdrop for translucent colors.
 * @returns Contrast ratio in `[1, 21]`.
 *
 * @example
 * ```ts
 * getContrastRatio("#000000", "#ffffff"); // 21
 * ```
 */
export const getContrastRatio = (
	upper: ColorInput,
	under: ColorInput,
	options: ContrastOptions = {},
): number => {
	const backdropArgb =
		options.backdrop === undefined
			? OPAQUE_WHITE
			: argbFromColor(options.backdrop);
	return contrastRatioFromArgb(
		argbFromColor(upper),
		argbFromColor(under),
		backdropArgb,
	);
};
