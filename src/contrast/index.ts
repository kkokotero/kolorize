/**
 * WCAG contrast calculation and validation module.
 *
 * @module contrast
 */

export { getContrastRatio, getRelativeLuminance } from "./ratio";
export { DEFAULT_CONTRAST_THRESHOLDS } from "./thresholds";
export { AA, AAA, LARGE, UI } from "../internal/core/constants";
export { meetsContrast, getContrastReport } from "./report";

/** Public option and report types for WCAG contrast checks. */
export type {
	ContrastCheck,
	ContrastOptions,
	ContrastReport,
	ContrastThresholds,
} from "./types";
