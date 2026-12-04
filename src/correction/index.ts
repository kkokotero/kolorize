/**
 * Perceptual color correction module.
 *
 * @module correction
 */

export { adjustToneForContrast } from "./adjust-tone-for-contrast";
export { correctColor } from "./correct-color";
export { correctColorPair } from "./correct-color-pair";

/** Hue harmonization helper used by the correction pipeline. */
export { harmonizeHue } from "./harmonize-hue";

/**
 * Numeric option enums. Each is an `as const` object that can be used like a
 * TypeScript enum without emitting a runtime enum IIFE.
 */
export { Layer, Preference, Strength } from "../internal/enums";

/** Public option and result types for perceptual color correction. */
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
