/**
 * WCAG contrast validation.
 *
 * @module contrast/report
 */

import { asHct, toHex } from "../internal/color";
import type { ColorInput } from "../internal/types";
import { getContrastRatio } from "./ratio";
import { DEFAULT_CONTRAST_THRESHOLDS } from "./thresholds";
import type {
	ContrastCheck,
	ContrastOptions,
	ContrastReport,
	ContrastThresholds,
} from "./types";

/**
 * Builds a WCAG report for a foreground/background pair.
 *
 * The report checks normal text (AA and AAA), large text (AA), and UI
 * components. Thresholds can be overridden through
 * {@link ContrastOptions.thresholds}.
 *
 * @param foreground - Foreground color.
 * @param background - Background color.
 * @param options - Threshold overrides and alpha backdrop.
 * @returns A structured WCAG report.
 *
 * @example
 * ```ts
 * const report = getContrastReport("#000000", "#ffffff");
 *
 * report.ratio; // 21
 * report.passesAAA; // true
 * ```
 */
export const getContrastReport = (
	foreground: ColorInput,
	background: ColorInput,
	options: ContrastOptions = {},
): ContrastReport => {
	const ratio = getContrastRatio(foreground, background, options);
	const thresholds: ContrastThresholds = {
		...DEFAULT_CONTRAST_THRESHOLDS,
		...options.thresholds,
	};

	const check = (required: number): ContrastCheck => ({
		required,
		ratio,
		passes: ratio >= required,
	});

	const normalText = check(thresholds.aa);
	const largeText = check(thresholds.large);
	const ui = check(thresholds.ui);
	const passesAAA = ratio >= thresholds.aaa;

	return {
		foreground: toHex(asHct(foreground)),
		background: toHex(asHct(background)),
		ratio,
		normalText,
		largeText,
		ui,
		passesAA: normalText.passes,
		passesAAA,
		passesAALarge: largeText.passes,
		passesUI: ui.passes,
		level: passesAAA ? "AAA" : normalText.passes ? "AA" : "fail",
	};
};

/**
 * Returns whether two colors reach a requested contrast ratio.
 *
 * @param foreground - Foreground color.
 * @param background - Background color.
 * @param minimum - Required contrast ratio.
 * @param options - Optional backdrop for translucent colors.
 * @returns `true` when the measured ratio reaches `minimum`.
 */
export const meetsContrast = (
	foreground: ColorInput,
	background: ColorInput,
	minimum: number,
	options: ContrastOptions = {},
): boolean => getContrastRatio(foreground, background, options) >= minimum;
