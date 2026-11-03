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
 * The result contains upper-layer candidates for when the input is under, and
 * under-layer candidates for when the input is upper.
 *
 * @param color - Source color.
 * @param options - Count, filters, and generation options.
 * @returns Suggestions grouped by the role of the generated candidate.
 */
export const suggestContrastColorsBothWays = (
	color: ColorInput,
	options: BothWaysOptions = {},
): ContrastSuggestionsBothWays => ({
	upper: suggestContrastColors(color, { ...options, role: "upper" }),
	under: suggestContrastColors(color, { ...options, role: "under" }),
});

/**
 * Returns the single best candidate in each direction.
 *
 * @param color - Source color.
 * @param options - Filters and generation options.
 * @returns The best upper-layer and under-layer candidates.
 */
export const suggestContrastPair = (
	color: ColorInput,
	options: BothWaysOptions = {},
): ContrastSuggestionPair => {
	const both = suggestContrastColorsBothWays(color, { ...options, count: 1 });

	return {
		upper: both.upper[0],
		under: both.under[0],
	};
};
