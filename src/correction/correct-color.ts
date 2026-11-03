/**
 * Conservative aesthetic color correction.
 *
 * @module correction/correct-color
 */

import { getContrastReport } from "../contrast/report";
import type { ContrastOptions } from "../contrast/types";
import { Hct } from "../hct";
import { asHct, clamp } from "../internal/color";
import type { ChromaRange, ColorInput, ToneRange } from "../internal/types";
import { adjustToneForContrast } from "./adjust-tone-for-contrast";
import { normalizeRange } from "./tone-search";
import type {
	AdjustToneForContrastOptions,
	CorrectionOptions,
	CorrectionResult,
} from "./types";

/** Default comfortable tone range used by {@link correctColor}. */
const DEFAULT_TONE_RANGE: ToneRange = [8, 92];

/** Default comfortable chroma range used by {@link correctColor}. */
const DEFAULT_CHROMA_RANGE: ChromaRange = [0, 80];

/**
 * CAM16 reports a small residual chroma for neutral sRGB grays (about 1.9 for
 * `#808080`). This threshold keeps those colors classified as grayscale when
 * the caller enables {@link CorrectionOptions.preserveGrayscale}.
 */
const NEAR_GRAY_CHROMA = 2.5;

/**
 * Applies a conservative aesthetic correction to a color.
 *
 * The default behavior:
 *
 * - Keeps hue unchanged.
 * - Pulls tone into `[8, 92]` so near-black and near-white colors are softened.
 * - Caps chroma at `80` so very saturated colors become less aggressive.
 * - Preserves grayscale colors instead of adding chroma.
 * - Optionally searches for a tone that satisfies a contrast target against a
 *   fixed color in the other layer.
 *
 * Every default can be overridden through {@link CorrectionOptions}. Use
 * `toneRange: [0, 100]` and `chromaRange: [0, 200]` to disable aesthetic
 * clamping.
 *
 * @param color - Color to correct.
 * @param options - Aesthetic bounds and optional contrast target.
 * @returns The original and corrected colors plus adjustment details.
 *
 * @example
 * ```ts
 * const result = correctColor("#00ff00");
 * result.corrected.chroma <= 80; // true
 *
 * const accessible = correctColor("#777777", {
 *   against: "#ffffff",
 *   minContrast: 7,
 * });
 * accessible.contrast?.passesAAA; // true
 * ```
 */
export const correctColor = (
	color: ColorInput,
	options: CorrectionOptions = {},
): CorrectionResult => {
	const original = asHct(color);
	const [minimumTone, maximumTone] = normalizeRange(
		options.toneRange ?? DEFAULT_TONE_RANGE,
	);
	const [minimumChroma, maximumChroma] = normalizeRange(
		options.chromaRange ?? DEFAULT_CHROMA_RANGE,
	);
	const preserveGrayscale = options.preserveGrayscale ?? true;
	const role = options.role ?? "upper";

	const tone = clamp(original.tone, minimumTone, maximumTone);
	const chroma =
		preserveGrayscale && original.chroma < NEAR_GRAY_CHROMA
			? original.chroma
			: clamp(original.chroma, minimumChroma, maximumChroma);

	let corrected = Hct.from(original.hue, chroma, tone, original.alpha);

	if (options.against !== undefined && options.minContrast !== undefined) {
		const adjustOptions: AdjustToneForContrastOptions = {
			toneRange: options.contrastToneRange ?? [0, 100],
			step: options.step ?? 1,
			role,
			...(options.prefer !== undefined ? { prefer: options.prefer } : {}),
			...(options.backdrop !== undefined ? { backdrop: options.backdrop } : {}),
		};

		corrected = adjustToneForContrast(
			corrected,
			options.against,
			options.minContrast,
			adjustOptions,
		);
	}

	const contrastOptions: ContrastOptions =
		options.backdrop !== undefined ? { backdrop: options.backdrop } : {};
	const contrast =
		options.against !== undefined
			? role === "upper"
				? getContrastReport(corrected, options.against, contrastOptions)
				: getContrastReport(options.against, corrected, contrastOptions)
			: undefined;

	return {
		original,
		corrected,
		changed:
			original.hue !== corrected.hue ||
			original.chroma !== corrected.chroma ||
			original.tone !== corrected.tone ||
			original.alpha !== corrected.alpha,
		tone: { from: original.tone, to: corrected.tone },
		chroma: { from: original.chroma, to: corrected.chroma },
		...(contrast !== undefined ? { contrast } : {}),
	};
};
