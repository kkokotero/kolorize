/**
 * Types for contrast-oriented color suggestions.
 *
 * @module suggestions/types
 */

import type { ContrastReport } from "../contrast/types";
import type { Hct } from "../hct";
import type { ColorInput } from "../internal/types";

/** Which side of the pair the input color occupies. */
export type ContrastRole = "foreground" | "background";

/** Origin of a generated contrast candidate. */
export type ContrastSuggestionSource =
	| "neutral"
	| "tonal"
	| "complement"
	| "analogous"
	| "triadic";

/** Options for {@link suggestContrastColors}. */
export interface ContrastSuggestionOptions {
	/**
	 * Side occupied by the input color. Defaults to `"foreground"`, so the
	 * generated candidates are foregrounds on top of the input.
	 */
	role?: ContrastRole;
	/** Maximum number of suggestions. Defaults to `5`. */
	count?: number;
	/** Optional lower bound for the measured contrast ratio. */
	minRatio?: number;
	/** Include black and white candidates. Defaults to `true`. */
	includeNeutrals?: boolean;
	/** Include tonal variants of the input hue. Defaults to `true`. */
	includeTonal?: boolean;
	/** Include complementary, analogous, and triadic hues. Defaults to `true`. */
	includeHueVariants?: boolean;
	/** Tone increment for generated candidates. Defaults to `10`. */
	toneStep?: number;
	/** Opaque backdrop used for translucent colors. Defaults to white. */
	backdrop?: ColorInput;
}

/** A generated color with its contrast information. */
export interface ContrastSuggestion {
	/** Generated HCT color. */
	color: Hct;
	/** Opaque hex representation of {@link ContrastSuggestion.color}. */
	hex: string;
	/** Measured contrast ratio against the input color. */
	ratio: number;
	/** Full WCAG report for the pair. */
	report: ContrastReport;
	/** How the candidate was generated. */
	source: ContrastSuggestionSource;
}

/** Suggestions in both directions for the same input color. */
export interface ContrastSuggestionsBothWays {
	/** Candidates to use as foreground when the input is the background. */
	foreground: ContrastSuggestion[];
	/** Candidates to use as background when the input is the foreground. */
	background: ContrastSuggestion[];
}

/** Options for {@link suggestContrastColorsBothWays}. */
export type BothWaysOptions = Omit<ContrastSuggestionOptions, "role">;

/** Best candidate in each direction. */
export interface ContrastSuggestionPair {
	/** Best foreground candidate when the input is the background. */
	foreground: ContrastSuggestion | undefined;
	/** Best background candidate when the input is the foreground. */
	background: ContrastSuggestion | undefined;
}
