/**
 * O(1) contrast-driven tone adjustment.
 *
 * The required tone is solved analytically from the WCAG ratio equation instead
 * of scanning a candidate ladder. Hue, chroma and alpha are preserved unless
 * the sRGB gamut requires a chroma reduction.
 *
 * @module correction/adjust-tone-for-contrast
 */

import { getContrastRatio } from "../contrast/ratio";
import type { Hct } from "../hct";
import { argbFromColor, asHct } from "../internal/color";
import {
	OPAQUE_WHITE,
	relativeLuminanceFromArgb,
} from "../internal/core/channels";
import { toneForContrast } from "../internal/core/contrast";
import { Layer } from "../internal/enums";
import { toLayer, toPreference } from "../internal/options";
import type { ColorInput } from "../internal/types";
import type { AdjustToneForContrastOptions } from "./types";

/**
 * Adjusts only the tone of a color until it reaches a contrast target.
 *
 * Hue, chroma and alpha are preserved as much as the sRGB gamut allows. The
 * required tone is solved in constant time from the WCAG ratio equation; no
 * candidate ladder is scanned. When the target is unreachable, the closest
 * representable tone is returned instead.
 *
 * @param color - Color to adjust, as an `Hct` instance or hex string.
 * @param against - Fixed color in the other layer.
 * @param minimum - Required WCAG contrast ratio.
 * @param options - Layer role, direction, tone bounds and backdrop.
 * @returns The adjusted color; the original instance is returned when it
 * already meets the target.
 *
 * @example
 * ```ts
 * const readable = adjustToneForContrast("#777777", "#ffffff", 4.5);
 * getContrastReport(readable, "#ffffff").passesAA; // true
 * ```
 */
export const adjustToneForContrast = (
	color: ColorInput,
	against: ColorInput,
	minimum: number,
	options: AdjustToneForContrastOptions = {},
): Hct => {
	const original = asHct(color);
	const role = toLayer(options.role);
	const backdropArgb =
		options.backdrop === undefined
			? OPAQUE_WHITE
			: argbFromColor(options.backdrop);
	const preference = toPreference(options.prefer);
	const contrastOptions =
		options.backdrop === undefined ? {} : { backdrop: options.backdrop };

	const getRatio = (candidate: Hct): number =>
		role === Layer.Upper
			? getContrastRatio(candidate, against, contrastOptions)
			: getContrastRatio(against, candidate, contrastOptions);

	if (getRatio(original) >= minimum) return original;

	const fixedLuminance = relativeLuminanceFromArgb(
		argbFromColor(against),
		backdropArgb,
	);
	let tone = toneForContrast(
		fixedLuminance,
		minimum,
		preference,
		original.tone,
	);

	if (options.toneRange !== undefined) {
		const low = Math.min(options.toneRange[0], options.toneRange[1]);
		const high = Math.max(options.toneRange[0], options.toneRange[1]);
		tone = Math.min(high, Math.max(low, tone));
	}

	return original.with({ t: tone });
};
