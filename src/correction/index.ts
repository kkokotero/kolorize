/**
 * Perceptual color correction module.
 *
 * @module correction
 */

export { adjustToneForContrast } from "./adjust-tone-for-contrast";
export { correctColor } from "./correct-color";
export { correctColorPair } from "./correct-color-pair";
export type {
	AdjustToneForContrastOptions,
	ContrastLayer,
	CorrectionAdjustment,
	CorrectionPairOptions,
	CorrectionPairResult,
	CorrectionOptions,
	CorrectionResult,
	CorrectionStrength,
} from "./types";
