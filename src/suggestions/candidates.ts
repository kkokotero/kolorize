/**
 * Candidate generation for contrast suggestions.
 *
 * @module suggestions/candidates
 */

import { Hct } from "../hct";
import { clamp } from "../internal/color";
import type {
	ContrastSuggestionOptions,
	ContrastSuggestionSource,
} from "./types";

/** Default tone increment used to generate candidates. */
const DEFAULT_TONE_STEP = 10;

/** Opaque black candidate, created once. */
const NEUTRAL_BLACK = Hct.from(0, 0, 0);

/** Opaque white candidate, created once. */
const NEUTRAL_WHITE = Hct.from(0, 0, 100);

/** Hex of the black candidate. */
const NEUTRAL_BLACK_HEX = NEUTRAL_BLACK.hex.hex;

/** Hex of the white candidate. */
const NEUTRAL_WHITE_HEX = NEUTRAL_WHITE.hex.hex;

/** Non-neutral hue rotations and their labels. */
const HUE_VARIANTS: ReadonlyArray<{
	offset: number;
	source: Extract<
		ContrastSuggestionSource,
		"complement" | "analogous" | "triadic"
	>;
}> = [
	{ offset: 180, source: "complement" },
	{ offset: 30, source: "analogous" },
	{ offset: -30, source: "analogous" },
	{ offset: 120, source: "triadic" },
	{ offset: -120, source: "triadic" },
];

/** An internal candidate before contrast is measured. */
export interface Candidate {
	/** Generated HCT color. */
	color: Hct;
	/** How the candidate was generated. */
	source: ContrastSuggestionSource;
}

/**
 * Builds the tone ladder used for generated candidates.
 *
 * @param step - Requested tone increment.
 * @returns Unique tones from 0 to 100, always including both endpoints.
 */
const buildTones = (step: number): number[] => {
	const safeStep = Math.max(1, Math.round(step));
	const tones = new Set<number>();

	for (let tone = 0; tone <= 100; tone += safeStep) {
		tones.add(tone);
	}

	tones.add(100);
	return [...tones];
};

/**
 * Generates raw candidates for a source color.
 *
 * Neutral candidates are inserted first so black and white win deduplication
 * over tonal candidates that render to the same hex.
 *
 * @param source - Input color.
 * @param options - Candidate-family switches and tone step.
 * @returns Deduplicated candidates in generation order.
 */
export const createCandidates = (
	source: Hct,
	options: ContrastSuggestionOptions,
): Candidate[] => {
	const candidates: Candidate[] = [];
	const seen = new Set<string>();

	const push = (color: Hct, sourceName: ContrastSuggestionSource): void => {
		const hex = color.hex.hex;
		if (seen.has(hex)) {
			return;
		}

		seen.add(hex);
		candidates.push({ color, source: sourceName });
	};

	const includeNeutrals = options.includeNeutrals ?? true;

	if (includeNeutrals) {
		push(NEUTRAL_BLACK, "neutral");
		push(NEUTRAL_WHITE, "neutral");
	}

	const tones = buildTones(options.toneStep ?? DEFAULT_TONE_STEP);
	const includeTonal = options.includeTonal ?? true;
	const includeHueVariants = options.includeHueVariants ?? true;

	if (includeTonal) {
		// Preserve the source character when it already has chroma. Grays get a
		// moderate default so the tonal ladder still contains identifiable hues.
		const chroma = source.chroma < 1 ? 32 : Math.min(80, source.chroma);

		for (const tone of tones) {
			push(Hct.from(source.hue, chroma, tone), "tonal");
		}
	}

	if (includeHueVariants) {
		// Keep hue variants colorful enough to be distinguishable, but avoid
		// amplifying already saturated sources.
		const chroma = source.chroma < 1 ? 32 : clamp(source.chroma, 24, 64);

		for (const variant of HUE_VARIANTS) {
			const hue = source.hue + variant.offset;

			for (const tone of tones) {
				push(Hct.from(hue, chroma, tone), variant.source);
			}
		}
	}

	if (!includeNeutrals) {
		// Pure black and white can also come from the tone ladders. Filter them
		// here so `includeNeutrals: false` means the same thing for every source.
		return candidates.filter(
			(candidate) =>
				candidate.color.hex.hex !== NEUTRAL_BLACK_HEX &&
				candidate.color.hex.hex !== NEUTRAL_WHITE_HEX,
		);
	}

	return candidates;
};
