/**
 * Perceptual color correction module.
 *
 * @module correction
 */

export { adjustToneForContrast } from "./adjust-tone-for-contrast";
export { correctColor } from "./correct-color";
export type {
	AdjustToneForContrastOptions,
	ContrastLayer,
	CorrectionAdjustment,
	CorrectionOptions,
	CorrectionResult,
} from "./types";
