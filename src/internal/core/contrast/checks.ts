/**
 * Boolean WCAG threshold checks on packed ARGB colors.
 *
 * @module internal/core/contrast/checks
 */

import { AAA, AA, LARGE, UI } from "../constants";
import { OPAQUE_WHITE } from "../channels";
import { meetsContrastFromArgb } from "./ratio";

/**
 * Whether two colors reach AA for normal text.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 4.5.
 */
export function passesAAFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, AA, backdropArgb);
}

/**
 * Whether two colors reach AAA for normal text.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 7.
 */
export function passesAAAFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, AAA, backdropArgb);
}

/**
 * Whether two colors reach AA for large text.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 3.
 */
export function passesLargeFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, LARGE, backdropArgb);
}

/**
 * Whether two colors reach the UI component threshold.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the ratio is at least 3.
 */
export function passesUIFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return meetsContrastFromArgb(upper, under, UI, backdropArgb);
}
