/**
 * Default WCAG 2.1 contrast thresholds.
 *
 * @module contrast/thresholds
 */

import type { ContrastThresholds } from "./types";

/** Default WCAG 2.1 thresholds used by {@link getContrastReport}. */
export const DEFAULT_CONTRAST_THRESHOLDS: ContrastThresholds = {
	aa: 4.5,
	aaa: 7,
	large: 3,
	ui: 3,
};
