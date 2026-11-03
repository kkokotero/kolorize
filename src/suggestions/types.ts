/**
 * Types for contrast-oriented color suggestions.
 *
 * @module suggestions/types
 */

import type { ContrastReport } from "../contrast/types";
import type { Hct } from "../hct";
import type { ColorInput } from "../internal/types";

/** Layer occupied by each generated candidate. */
export type ContrastRole = "upper" | "under";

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
	 * Layer occupied by each candidate. Defaults to `"upper"`, placing the
	 * candidate above the input color.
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
	/** Candidates to place above the input color. */
	upper: ContrastSuggestion[];
	/** Candidates to place beneath the input color. */
	under: ContrastSuggestion[];
}

/** Options for {@link suggestContrastColorsBothWays}. */
export type BothWaysOptions = Omit<ContrastSuggestionOptions, "role">;

/** Best candidate in each direction. */
export interface ContrastSuggestionPair {
	/** Best candidate to place above the input color. */
	upper: ContrastSuggestion | undefined;
	/** Best candidate to place beneath the input color. */
	under: ContrastSuggestion | undefined;
}
