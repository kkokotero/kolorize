/**
 * Contrast-driven tone adjustment.
 *
 * @module correction/adjust-tone-for-contrast
 */

import { getContrastRatio } from "../contrast/ratio";
import type { ContrastOptions } from "../contrast/types";
import type { Hct } from "../hct";
import { asHct } from "../internal/color";
import type { ColorInput } from "../internal/types";
import { buildToneCandidates } from "./tone-search";
import type { AdjustToneForContrastOptions } from "./types";

/**
 * Adjusts only the tone of a color until it reaches a contrast target.
 *
 * Hue, chroma, and alpha are preserved as much as the sRGB gamut allows. When
 * multiple tones satisfy the target, the search preference decides which one
 * wins. If no tone reaches the target, the highest-contrast candidate found is
 * returned instead.
 *
 * @param color - Color to adjust.
 * @param against - Fixed color in the other layer.
 * @param minimum - Required WCAG contrast ratio.
 * @param options - Layer role, search direction, tone bounds, step, and backdrop.
 * @returns The adjusted color, or the closest option when the target is
 * unreachable.
 *
 * @example
 * ```ts
 * const readable = adjustToneForContrast("#777777", "#ffffff", 7);
 * getContrastReport(readable, "#ffffff").passesAAA; // true
 * ```
 */
export const adjustToneForContrast = (
	color: ColorInput,
	against: ColorInput,
	minimum: number,
	options: AdjustToneForContrastOptions = {},
): Hct => {
	const originalColor = asHct(color);
	const fixedColor = asHct(against);
	const role = options.role ?? "upper";
	const contrastOptions: ContrastOptions =
		options.backdrop !== undefined ? { backdrop: options.backdrop } : {};
	const getCandidateRatio = (candidateColor: Hct): number =>
		role === "upper"
			? getContrastRatio(candidateColor, fixedColor, contrastOptions)
			: getContrastRatio(fixedColor, candidateColor, contrastOptions);

	if (getCandidateRatio(originalColor) >= minimum) {
		return originalColor;
	}

	const [minimumTone, maximumTone] = options.toneRange ?? [0, 100];
	const candidates = buildToneCandidates(
		originalColor.tone,
		minimumTone,
		maximumTone,
		options.step ?? 1,
		options.prefer ?? "closest",
	);

	let bestCandidate = originalColor;
	let bestRatio = getCandidateRatio(originalColor);

	for (const tone of candidates) {
		const candidateColor = originalColor.with({ t: tone });
		const ratio = getCandidateRatio(candidateColor);

		if (ratio > bestRatio) {
			bestCandidate = candidateColor;
			bestRatio = ratio;
		}

		if (ratio >= minimum) {
			return candidateColor;
		}
	}

	return bestCandidate;
};
