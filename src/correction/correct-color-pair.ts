/**
 * Perceptual correction for a pair of layered colors.
 *
 * @module correction/correct-color-pair
 */

import { getContrastReport } from "../contrast/report";
import type { ContrastOptions } from "../contrast/types";
import { asHct } from "../internal/color";
import type { ColorInput } from "../internal/types";
import { correctColor } from "./correct-color";
import type {
	CorrectionPairOptions,
	CorrectionPairResult,
	CorrectionOptions,
} from "./types";

/**
 * Removes pair-only settings before correcting the non-selected layer.
 *
 * @param options - Full pair options.
 * @returns Correction options without `role` and `minContrast`.
 */
const withoutPairSettings = (
	options: CorrectionPairOptions,
): Omit<CorrectionOptions, "against" | "role" | "minContrast"> => {
	const {
		role: _role,
		minContrast: _minContrast,
		...correctionOptions
	} = options;
	return correctionOptions;
};

/**
 * Softens and harmonizes both layers, then adjusts the selected layer to meet
 * the requested contrast ratio when possible.
 *
 * Medium and strong profiles reduce chroma on both colors and subtly harmonize
 * each hue toward the other. The selected role is tone-adjusted last so its
 * contrast is measured against the final color in the opposite layer.
 *
 * @param upper - Original color in the upper layer.
 * @param under - Original color in the under layer.
 * @param options - Comfort strength, contrast target, and correction overrides.
 * @returns Corrected colors and a report for the final pair.
 *
 * @example
 * ```ts
 * const result = correctColorPair("#00ff40", "#ff0000", {
 *   minContrast: 4.5,
 *   strength: "medium",
 * });
 *
 * result.contrast.passesAA; // true
 * ```
 */
export const correctColorPair = (
	upper: ColorInput,
	under: ColorInput,
	options: CorrectionPairOptions = {},
): CorrectionPairResult => {
	const role = options.role ?? "upper";
	const fixedSettings = withoutPairSettings(options);
	let correctedUpper;
	let correctedUnder;

	if (role === "upper") {
		correctedUnder = correctColor(under, {
			...fixedSettings,
			against: upper,
			role: "under",
		});
		correctedUpper = correctColor(upper, {
			...options,
			against: correctedUnder.corrected,
			role: "upper",
		});
	} else {
		correctedUpper = correctColor(upper, {
			...fixedSettings,
			against: under,
			role: "upper",
		});
		correctedUnder = correctColor(under, {
			...options,
			against: correctedUpper.corrected,
			role: "under",
		});
	}

	const upperColor = asHct(correctedUpper.corrected);
	const underColor = asHct(correctedUnder.corrected);
	const contrastOptions: ContrastOptions =
		options.backdrop !== undefined ? { backdrop: options.backdrop } : {};
	const contrast = getContrastReport(upperColor, underColor, contrastOptions);

	return {
		upper: { ...correctedUpper, contrast },
		under: { ...correctedUnder, contrast },
		contrast,
	};
};
