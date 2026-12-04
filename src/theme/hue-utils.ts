/**
 * Shared hue math for HCT color schemes.
 *
 * These helpers were previously copied into every scheme variant. They operate
 * on plain hue values, so they can be reused by custom schemes and by callers
 * building their own tonal systems.
 *
 * @module theme/hue-utils
 */

/**
 * Wraps a hue angle into the interval `[0, 360)`.
 *
 * @param hue - Hue angle in degrees. Any finite value is accepted, including
 * negative values and values greater than one full turn.
 * @returns The equivalent hue in `[0, 360)`.
 *
 * @example
 * ```ts
 * normalizeHue(-30); // 330
 * normalizeHue(390); // 30
 * ```
 */
export function normalizeHue(hue: number): number {
	return hue >= 0 && hue < 360 ? hue : ((hue % 360) + 360) % 360;
}

/**
 * Returns the value assigned to the hue interval containing the input.
 *
 * Breakpoints define half-open intervals `[start, end)`. The number of used
 * intervals is the smaller of `breakpoints.length - 1` and `values.length`.
 *
 * @param hue - Hue angle in degrees.
 * @param breakpoints - Hue breakpoints delimiting the intervals.
 * @param values - Value for each interval.
 * @returns The matching value, or `0` when no interval contains the hue.
 */
export function piecewiseValue(
	hue: number,
	breakpoints: readonly number[],
	values: readonly number[],
): number {
	const size = Math.min(breakpoints.length - 1, values.length);
	for (let index = 0; index < size; index += 1) {
		const start = breakpoints[index];
		const end = breakpoints[index + 1];
		const value = values[index];
		if (
			start !== undefined &&
			end !== undefined &&
			value !== undefined &&
			hue >= start &&
			hue < end
		) {
			return value;
		}
	}
	return 0;
}

/**
 * Returns a piecewise-adjusted hue normalized to `[0, 360)`.
 *
 * @param hue - Input hue in degrees.
 * @param breakpoints - Hue breakpoints delimiting the intervals.
 * @param values - Hue values for each interval.
 * @returns The adjusted hue.
 */
export function piecewiseHue(
	hue: number,
	breakpoints: readonly number[],
	values: readonly number[],
): number {
	return normalizeHue(piecewiseValue(hue, breakpoints, values));
}

/**
 * Rotates a hue by a piecewise amount.
 *
 * @param hue - Input hue in degrees.
 * @param breakpoints - Hue breakpoints delimiting the intervals.
 * @param rotations - Rotation in degrees for each interval.
 * @returns The rotated hue in `[0, 360)`.
 */
export function rotateHue(
	hue: number,
	breakpoints: readonly number[],
	rotations: readonly number[],
): number {
	return normalizeHue(hue + piecewiseValue(hue, breakpoints, rotations));
}

/**
 * Returns the Material error-palette hue for a seed hue.
 *
 * The hue is selected with a fixed piecewise table that keeps error colors in
 * the red range while following the seed around the hue circle.
 *
 * @param hue - Seed hue in degrees.
 * @returns The error palette hue in `[0, 360)`.
 */
export function errorPaletteHue(hue: number): number {
	return piecewiseHue(
		hue,
		[0, 3, 13, 23, 33, 43, 153, 273, 360],
		[12, 22, 32, 12, 22, 32, 22, 12],
	);
}
