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
 * @param background - Background color used for the contrast calculation.
 * @param minimum - Required WCAG contrast ratio.
 * @param options - Search direction, tone bounds, step, and alpha backdrop.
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
	background: ColorInput,
	minimum: number,
	options: AdjustToneForContrastOptions = {},
): Hct => {
	const source = asHct(color);
	const target = asHct(background);
	const contrastOptions: ContrastOptions =
		options.backdrop !== undefined ? { backdrop: options.backdrop } : {};
	const ratioOf = (candidate: Hct): number =>
		getContrastRatio(candidate, target, contrastOptions);

	if (ratioOf(source) >= minimum) {
		return source;
	}

	const [minimumTone, maximumTone] = options.toneRange ?? [0, 100];
	const candidates = buildToneCandidates(
		source.tone,
		minimumTone,
		maximumTone,
		options.step ?? 1,
		options.prefer ?? "closest",
	);

	let best = source;
	let bestRatio = ratioOf(source);

	for (const tone of candidates) {
		const candidate = source.with({ t: tone });
		const ratio = ratioOf(candidate);

		if (ratio > bestRatio) {
			best = candidate;
			bestRatio = ratio;
		}

		if (ratio >= minimum) {
			return candidate;
		}
	}

	return best;
};
