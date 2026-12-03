/**
 * Contrast-oriented color suggestions module.
 *
 * @module suggestions
 */

export {
	suggestContrastColor,
	suggestContrastColors,
} from "./suggest-contrast-colors";
export {
	suggestContrastPair,
	suggestContrastColorsBothWays,
} from "./both-ways";

/** Public option and result types for contrast-oriented suggestions. */
export type {
	BothWaysOptions,
	ContrastRole,
	ContrastSuggestion,
	ContrastSuggestionOptions,
	ContrastSuggestionPair,
	ContrastSuggestionsBothWays,
	ContrastSuggestionSource,
} from "./types";
