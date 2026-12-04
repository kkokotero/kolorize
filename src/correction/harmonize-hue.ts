/**
 * Perceptual hue harmonization used by color correction.
 *
 * @module correction/harmonize-hue
 */

/**
 * Rotates one hue partway toward another along the shortest arc.
 *
 * The rotation is capped so that harmonizing a pair never overrides the
 * character of the adjusted color. Hue is wrapped into `[0, 360)` afterwards.
 *
 * @param hue - Original hue in degrees.
 * @param towardHue - Target hue in degrees.
 * @param maximumShift - Maximum rotation in degrees.
 * @returns A hue in `[0, 360)`.
 *
 * @example
 * ```ts
 * harmonizeHue(350, 10, 15); // 0
 * ```
 */
export function harmonizeHue(
	hue: number,
	towardHue: number,
	maximumShift: number,
): number {
	const difference = ((towardHue - hue + 540) % 360) - 180;
	const shift =
		Math.sign(difference) * Math.min(Math.abs(difference) / 2, maximumShift);
	return (hue + shift + 360) % 360;
}
