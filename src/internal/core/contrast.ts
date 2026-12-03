/**
 * Pure, scalar WCAG contrast primitives.
 *
 * All functions take packed ARGB integers and return one number or boolean.
 * No strings, objects or module state are involved in the calculations.
 *
 * @module internal/core/contrast
 */

import { Preference } from "../enums";
import {
	clamp,
	flattenArgb,
	linearizeByte,
	luminanceFromLinear,
	luminanceFromTone,
	OPAQUE_WHITE,
	toneFromLuminance,
} from "./channels";
import { AA, AAA, LARGE, UI } from "./constants";

/**
 * WCAG 2.1 contrast ratio between two packed ARGB colors.
 *
 * The upper color is composited over the under color, and the under color is
 * composited over `backdropArgb` when translucent. For opaque colors the ratio
 * is symmetric.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns Contrast ratio in `[1, 21]`.
 *
 * @example
 * ```ts
 * contrastRatioFromArgb(0xff000000, 0xffffffff); // 21
 * ```
 */
export function contrastRatioFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): number {
	const underRgb = flattenArgb(under, backdropArgb);
	const upperRgb = flattenArgb(upper, underRgb);
	const upperLuminance = luminanceFromLinear(
		linearizeByte((upperRgb >> 16) & 255),
		linearizeByte((upperRgb >> 8) & 255),
		linearizeByte(upperRgb & 255),
	);
	const underLuminance = luminanceFromLinear(
		linearizeByte((underRgb >> 16) & 255),
		linearizeByte((underRgb >> 8) & 255),
		linearizeByte(underRgb & 255),
	);
	return (
		(Math.max(upperLuminance, underLuminance) + 0.05) /
		(Math.min(upperLuminance, underLuminance) + 0.05)
	);
}

/**
 * Whether two colors reach a requested contrast ratio.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param minimum - Required ratio, typically one of the exported thresholds.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the measured ratio is at least `minimum`.
 */
export function meetsContrastFromArgb(
	upper: number,
	under: number,
	minimum: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return contrastRatioFromArgb(upper, under, backdropArgb) >= minimum;
}

/**
 * Highest normal-text WCAG level reached by a pair.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `0` (fail), `1` (AA) or `2` (AAA).
 */
export function contrastLevelFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): 0 | 1 | 2 {
	const ratio = contrastRatioFromArgb(upper, under, backdropArgb);
	return ratio >= AAA ? 2 : ratio >= AA ? 1 : 0;
}

/**
 * Solves, in constant time, the tone that reaches a contrast target.
 *
 * The WCAG equation is inverted directly:
 * `L_dark = (L_fixed + 0.05) / ratio - 0.05` and
 * `L_light = ratio * (L_fixed + 0.05) - 0.05`. The chosen luminance is then
 * converted to CIE L*. A 1% margin absorbs the error introduced when the tone
 * is rendered back to 8-bit sRGB; the ratio is capped at 21:1.
 *
 * @param fixedLuminance - Relative luminance of the fixed color, in `[0, 1]`.
 * @param minimum - Required contrast ratio.
 * @param preference - Direction to prefer when both solutions are valid.
 * @param startingTone - Original tone, used by `Preference.Closest`.
 * @returns The tone to render, clamped to `[0, 100]`.
 */
export function toneForContrast(
	fixedLuminance: number,
	minimum: number,
	preference: Preference,
	startingTone: number,
): number {
	const effectiveMinimum = Math.min(21, minimum * 1.01);
	const base = fixedLuminance + 0.05;
	const darker = base / effectiveMinimum - 0.05;
	const lighter = base * effectiveMinimum - 0.05;
	const darkerValid = darker >= 0 && darker <= 1;
	const lighterValid = lighter >= 0 && lighter <= 1;

	let target: number;
	if (preference === Preference.Lighter) {
		target = lighterValid ? lighter : darker;
	} else if (preference === Preference.Darker) {
		target = darkerValid ? darker : lighter;
	} else if (lighterValid && darkerValid) {
		const startLuminance = luminanceFromTone(startingTone);
		target =
			Math.abs(lighter - startLuminance) <= Math.abs(darker - startLuminance)
				? lighter
				: darker;
	} else {
		target = lighterValid ? lighter : darker;
	}

	return toneFromLuminance(clamp(target, 0, 1));
}

/**
 * Whether two colors reach AA for normal text.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 4.5.
 */
export function passesAAFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, AA, backdropArgb);
}

/**
 * Whether two colors reach AAA for normal text.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 7.
 */
export function passesAAAFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, AAA, backdropArgb);
}

/**
 * Whether two colors reach AA for large text.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 3.
 */
export function passesLargeFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, LARGE, backdropArgb);
}

/**
 * Whether two colors reach the UI component threshold.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 3.
 */
export function passesUIFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, UI, backdropArgb);
}
