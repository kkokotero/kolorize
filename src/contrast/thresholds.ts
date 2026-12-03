/**
 * Default WCAG 2.1 contrast thresholds.
 *
 * @module contrast/thresholds
 */

import { AA, AAA, LARGE, UI } from "../internal/core/constants";
import type { ContrastThresholds } from "./types";

/** Default WCAG 2.1 thresholds used by {@link getContrastReport}. */
export const DEFAULT_CONTRAST_THRESHOLDS: ContrastThresholds = {
	aa: AA,
	aaa: AAA,
	large: LARGE,
	ui: UI,
};
