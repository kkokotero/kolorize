/**
 * WCAG contrast calculation and validation module.
 *
 * @module contrast
 */

export { getContrastRatio, getRelativeLuminance } from "./ratio";
export { DEFAULT_CONTRAST_THRESHOLDS } from "./thresholds";
export { meetsContrast, getContrastReport } from "./report";
export type {
	ContrastCheck,
	ContrastOptions,
	ContrastReport,
	ContrastThresholds,
} from "./types";
