/**
 * Constant-time tone solving for WCAG contrast targets.
 *
 * @module internal/core/contrast/tone
 */

import { Preference } from "../../enums";
import { clamp } from "../channels";
import {
	luminanceFromTone,
	toneFromLuminance,
} from "../channels/srgb";

/**
 * Solves the tone that reaches a contrast target in constant time.
 *
 * The WCAG equation is inverted directly:
 * `L_dark = (L_fixed + 0.05) / ratio - 0.05` and
 * `L_light = ratio * (L_fixed + 0.05) - 0.05`. The chosen luminance is then
 * converted to CIE L*. A 1% margin absorbs the error introduced when the tone
 * is rendered back to 8-bit sRGB; the ratio is capped at 21:1.
 *
 * @param fixedLuminance - Relative luminance of the fixed color, in `[0, 1]`.
 * @param minimum - Required contrast ratio.
 * @param preference - Direction to prefer when both solutions are valid.
 * @param startingTone - Original tone, used by `Preference.Closest`.
 * @returns The tone to render, clamped to `[0, 100]`.
 */
export function toneForContrast(
	fixedLuminance: number,
	minimum: number,
	preference: Preference,
	startingTone: number,
): number {
	const effectiveMinimum = Math.min(21, minimum * 1.01);
	const base = fixedLuminance + 0.05;
	const darker = base / effectiveMinimum - 0.05;
	const lighter = base * effectiveMinimum - 0.05;
	const darkerValid = darker >= 0 && darker <= 1;
	const lighterValid = lighter >= 0 && lighter <= 1;

	let target: number;
	if (preference === Preference.Lighter) {
		target = lighterValid ? lighter : darker;
	} else if (preference === Preference.Darker) {
		target = darkerValid ? darker : lighter;
	} else if (lighterValid && darkerValid) {
		const startLuminance = luminanceFromTone(startingTone);
		target =
			Math.abs(lighter - startLuminance) <= Math.abs(darker - startLuminance)
				? lighter
				: darker;
	} else {
		target = lighterValid ? lighter : darker;
	}

	return toneFromLuminance(clamp(target, 0, 1));
}
