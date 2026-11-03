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
 * Builds a WCAG report for an upper/under color pair.
 *
 * The report checks normal text (AA and AAA), large text (AA), and UI
 * components. Thresholds can be overridden through
 * {@link ContrastOptions.thresholds}.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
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
	upper: ColorInput,
	under: ColorInput,
	options: ContrastOptions = {},
): ContrastReport => {
	const ratio = getContrastRatio(upper, under, options);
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
		upper: toHex(asHct(upper)),
		under: toHex(asHct(under)),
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
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param minimum - Required contrast ratio.
 * @param options - Optional backdrop for translucent colors.
 * @returns `true` when the measured ratio reaches `minimum`.
 */
export const meetsContrast = (
	upper: ColorInput,
	under: ColorInput,
	minimum: number,
	options: ContrastOptions = {},
): boolean => getContrastRatio(upper, under, options) >= minimum;
