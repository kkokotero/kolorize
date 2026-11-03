/**
 * Input normalization for HCT coordinates.
 *
 * @module coordinates
 */

import type { HctChannels } from "./formats/types";

/**
 * Normalizes raw HCT input into the canonical coordinate ranges.
 *
 * The normalization rules mirror the invariants expected by the rest of the
 * library:
 *
 * - Hue is cyclic and is wrapped into the interval `[0, 360)`.
 * - Chroma is bounded below by zero; there is no upper bound because the gamut
 *   solver reduces out-of-range chroma later.
 * - Tone is clamped to the closed interval `[0, 100]`.
 *
 * @param hue - Hue angle in degrees. Any finite value is accepted, including
 * negative values and values greater than one full turn.
 * @param chroma - Perceived colorfulness in CAM16 units.
 * @param tone - CIE L* tone on a scale from 0 (black) to 100 (white).
 * @returns A new object containing the normalized `h`, `c`, and `t` values.
 *
 * @example
 * ```ts
 * normalizeHct(-30, -5, 140); // { h: 330, c: 0, t: 100 }
 * ```
 */
export const normalizeHct = (
	hue: number,
	chroma: number,
	tone: number,
): HctChannels => ({
	// The double modulo converts negative results back into [0, 360).
	h: ((hue % 360) + 360) % 360,
	// Chroma cannot be negative, but it is intentionally not capped here.
	c: Math.max(0, chroma),
	// Tone is clamped so downstream luminance math stays inside [0, 100].
	t: Math.min(100, Math.max(0, tone)),
});
