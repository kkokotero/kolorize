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
	CorrectionStrength,
} from "./types";

/**
 * CAM16 reports a small residual chroma for neutral sRGB grays (about 1.9 for
 * `#808080`). This threshold keeps those colors classified as grayscale when
 * the caller enables {@link CorrectionOptions.preserveGrayscale}.
 */
const NEAR_GRAY_CHROMA = 2.5;

const CORRECTION_PROFILES: Record<
	CorrectionStrength,
	{ toneRange: ToneRange; chromaRange: ChromaRange; maxHueShift: number }
> = {
	soft: { toneRange: [8, 92], chromaRange: [0, 80], maxHueShift: 0 },
	medium: { toneRange: [10, 90], chromaRange: [0, 48], maxHueShift: 7.5 },
	strong: { toneRange: [14, 86], chromaRange: [0, 32], maxHueShift: 15 },
};

const harmonizeHue = (
	hue: number,
	towardHue: number,
	maximumShift: number,
): number => {
	const difference = ((towardHue - hue + 540) % 360) - 180;
	const shift =
		Math.sign(difference) * Math.min(Math.abs(difference) / 2, maximumShift);
	return (hue + shift + 360) % 360;
};

/**
 * Applies a perceptual color correction with optional comfort intensity.
 *
 * The default behavior:
 *
 * - Uses a configurable comfort profile to soften tone and chroma.
 * - Keeps hue unchanged at soft strength; medium and strong harmonize it
 *   slightly toward `against`.
 * - Preserves grayscale colors instead of adding chroma.
 * - Optionally searches for a tone that satisfies a contrast target against a
 *   fixed color in the other layer.
 *
 * `strength` defaults to `"soft"` to preserve the original behavior. Explicit
 * tone and chroma ranges override the selected profile.
 *
 * @param color - Color to correct.
 * @param options - Aesthetic bounds and optional contrast target.
 * @returns The original and corrected colors plus adjustment details.
 *
 * @example
 * ```ts
 * const result = correctColor("#00ff40", {
 *   against: "#ff0000",
 *   strength: "strong",
 * });
 * result.corrected.chroma <= 32; // true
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
	const profile = CORRECTION_PROFILES[options.strength ?? "soft"];
	const [minimumTone, maximumTone] = normalizeRange(
		options.toneRange ?? profile.toneRange,
	);
	const [minimumChroma, maximumChroma] = normalizeRange(
		options.chromaRange ?? profile.chromaRange,
	);
	const preserveGrayscale = options.preserveGrayscale ?? true;
	const role = options.role ?? "upper";
	const fixedColor =
		options.against !== undefined ? asHct(options.against) : undefined;
	const hue =
		fixedColor !== undefined &&
		profile.maxHueShift > 0 &&
		original.chroma >= NEAR_GRAY_CHROMA &&
		fixedColor.chroma >= NEAR_GRAY_CHROMA
			? harmonizeHue(original.hue, fixedColor.hue, profile.maxHueShift)
			: original.hue;

	const tone = clamp(original.tone, minimumTone, maximumTone);
	const chroma =
		preserveGrayscale && original.chroma < NEAR_GRAY_CHROMA
			? original.chroma
			: clamp(original.chroma, minimumChroma, maximumChroma);

	let corrected = Hct.from(hue, chroma, tone, original.alpha);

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
