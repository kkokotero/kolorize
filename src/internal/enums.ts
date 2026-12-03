/**
 * Numeric option enums used by the scalar core.
 *
 * Each enum is a plain `as const` object: consumers get ergonomic named values
 * while no `enum` IIFE or reverse mapping is emitted at module load.
 *
 * @module internal/enums
 */

/** Comfort profile used by the corrector. */
export const Strength = {
	Soft: 0,
	Medium: 1,
	Strong: 2,
} as const;

/** Union of the numeric strength values (`0 | 1 | 2`). */
export type Strength = (typeof Strength)[keyof typeof Strength];

/** Layer occupied by a color relative to the other one. */
export const Layer = {
	Upper: 0,
	Under: 1,
} as const;

/** Union of the numeric layer values (`0 | 1`). */
export type Layer = (typeof Layer)[keyof typeof Layer];

/** Preferred direction when several tones satisfy a contrast target. */
export const Preference = {
	Closest: 0,
	Lighter: 1,
	Darker: 2,
} as const;

/** Union of the numeric preference values (`0 | 1 | 2`). */
export type Preference = (typeof Preference)[keyof typeof Preference];
