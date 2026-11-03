/**
 * Packed RGB to HSL conversion.
 *
 * @module formats/hsl
 */

import type { HslChannels } from "./types";

/**
 * Converts packed 8-bit RGB channels to rounded HSL channel values.
 *
 * The conversion follows the standard CSS HSL definition: hue is expressed in
 * degrees in `[0, 360)`, while saturation and lightness are percentages in
 * `[0, 100]`. All outputs are rounded to integers for a compact public API.
 *
 * @param rgbValue - Packed integer in `0xRRGGBB` form.
 * @returns The hue, saturation, and lightness channels.
 *
 * @example
 * ```ts
 * unpackHsl(0xff0000); // { h: 0, s: 100, l: 50 }
 * ```
 */
export const unpackHsl = (rgbValue: number): HslChannels => {
	// Normalize each byte into [0, 1] before applying the HSL formulas.
	const red = ((rgbValue >> 16) & 0xff) / 255;
	const green = ((rgbValue >> 8) & 0xff) / 255;
	const blue = (rgbValue & 0xff) / 255;

	// The delta between the largest and smallest channel drives both hue and
	// saturation; a delta of zero means the color is a neutral gray.
	const maximum = Math.max(red, green, blue);
	const minimum = Math.min(red, green, blue);
	const delta = maximum - minimum;
	const lightness = (maximum + minimum) / 2;

	let hue = 0;
	if (delta !== 0) {
		// Determine which channel is dominant and map the color onto one of the
		// six 60-degree sectors of the hue circle.
		if (maximum === red) hue = ((green - blue) / delta) % 6;
		else if (maximum === green) hue = (blue - red) / delta + 2;
		else hue = (red - green) / delta + 4;

		// Convert sector units to degrees and wrap negative angles.
		hue = Math.round(hue * 60);
		if (hue < 0) hue += 360;
	}

	// Neutral colors have zero saturation; otherwise use the standard formula
	// that accounts for the distance from mid-lightness.
	const saturation =
		delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));

	return {
		h: Math.round(hue),
		s: Math.round(saturation * 100),
		l: Math.round(lightness * 100),
	};
};
