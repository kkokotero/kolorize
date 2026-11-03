/**
 * Bidirectional contrast suggestions.
 *
 * @module suggestions/both-ways
 */

import type { ColorInput } from "../internal/types";
import { suggestContrastColors } from "./suggest-contrast-colors";
import type {
	BothWaysOptions,
	ContrastSuggestionPair,
	ContrastSuggestionsBothWays,
} from "./types";

/**
 * Finds the best contrasting colors in both directions.
 *
 * The result contains foreground candidates for when the input is used as a
 * background, and background candidates for when the input is used as a
 * foreground.
 *
 * @param color - Source color.
 * @param options - Count, filters, and generation options.
 * @returns Suggestions grouped by the role of the generated candidate.
 */
export const suggestContrastColorsBothWays = (
	color: ColorInput,
	options: BothWaysOptions = {},
): ContrastSuggestionsBothWays => ({
	foreground: suggestContrastColors(color, { ...options, role: "foreground" }),
	background: suggestContrastColors(color, { ...options, role: "background" }),
});

/**
 * Returns the single best candidate in each direction.
 *
 * @param color - Source color.
 * @param options - Filters and generation options.
 * @returns The best foreground and background candidates.
 */
export const suggestContrastPair = (
	color: ColorInput,
	options: BothWaysOptions = {},
): ContrastSuggestionPair => {
	const both = suggestContrastColorsBothWays(color, { ...options, count: 1 });

	return {
		foreground: both.foreground[0],
		background: both.background[0],
	};
};
