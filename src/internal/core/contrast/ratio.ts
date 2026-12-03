/**
 * WCAG contrast ratio and level calculations on packed ARGB colors.
 *
 * @module internal/core/contrast/ratio
 */

import { AAA, AA } from "../constants";
import {
	alphaFromArgb,
	flattenArgb,
	linearizeByte,
	luminanceFromLinear,
	OPAQUE_WHITE,
} from "../channels";

/**
 * WCAG 2.1 contrast ratio between two packed ARGB colors.
 *
 * The upper color is composited over the under color, and the under color is
 * composited over `backdropArgb` when translucent. For opaque colors the ratio
 * is symmetric.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns Contrast ratio in `[1, 21]`.
 */
export function contrastRatioFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): number {
	// Fast path: both colors opaque — no compositing needed, ratio is symmetric.
	const upperAlpha = alphaFromArgb(upper);
	const underAlpha = alphaFromArgb(under);
	if (upperAlpha >= 1 && underAlpha >= 1) {
		const upperRgb = upper & 0xffffff;
		const underRgb = under & 0xffffff;
		const upperLuminance = luminanceFromLinear(
			linearizeByte((upperRgb >> 16) & 255),
			linearizeByte((upperRgb >> 8) & 255),
			linearizeByte(upperRgb & 255),
		);
		const underLuminance = luminanceFromLinear(
			linearizeByte((underRgb >> 16) & 255),
			linearizeByte((underRgb >> 8) & 255),
			linearizeByte(underRgb & 255),
		);
		return (
			(Math.max(upperLuminance, underLuminance) + 0.05) /
			(Math.min(upperLuminance, underLuminance) + 0.05)
		);
	}

	const underRgb = flattenArgb(under, backdropArgb);
	const upperRgb = flattenArgb(upper, underRgb);
	const upperLuminance = luminanceFromLinear(
		linearizeByte((upperRgb >> 16) & 255),
		linearizeByte((upperRgb >> 8) & 255),
		linearizeByte(upperRgb & 255),
	);
	const underLuminance = luminanceFromLinear(
		linearizeByte((underRgb >> 16) & 255),
		linearizeByte((underRgb >> 8) & 255),
		linearizeByte(underRgb & 255),
	);
	return (
		(Math.max(upperLuminance, underLuminance) + 0.05) /
		(Math.min(upperLuminance, underLuminance) + 0.05)
	);
}

/**
 * Whether two colors reach a requested contrast ratio.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param minimum - Required ratio.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `true` when the measured ratio reaches `minimum`.
 */
export function meetsContrastFromArgb(
	upper: number,
	under: number,
	minimum: number,
	backdropArgb = OPAQUE_WHITE,
): boolean {
	return contrastRatioFromArgb(upper, under, backdropArgb) >= minimum;
}

/**
 * Highest normal-text WCAG level reached by a pair.
 *
 * @param upper - Color in the upper layer.
 * @param under - Color in the under layer.
 * @param backdropArgb - Opaque backdrop. Defaults to opaque white.
 * @returns `0` (fail), `1` (AA) or `2` (AAA).
 */
export function contrastLevelFromArgb(
	upper: number,
	under: number,
	backdropArgb = OPAQUE_WHITE,
): 0 | 1 | 2 {
	const ratio = contrastRatioFromArgb(upper, under, backdropArgb);
	return ratio >= AAA ? 2 : ratio >= AA ? 1 : 0;
}
