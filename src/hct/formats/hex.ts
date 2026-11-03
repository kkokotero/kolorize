/**
 * Utilities for parsing and formatting hexadecimal color strings.
 *
 * The module accepts the four CSS hexadecimal notations (`#rgb`, `#rgba`,
 * `#rrggbb`, and `#rrggbbaa`) with or without the leading `#`, and it emits
 * lowercase `#rrggbb` / `#rrggbbaa` strings.
 *
 * @module formats/hex
 */

/** Parsed RGB channels and normalized opacity from a hexadecimal color. */
export type ParsedHexColor = {
	/** Red channel as an 8-bit integer in `[0, 255]`. */
	red: number;
	/** Green channel as an 8-bit integer in `[0, 255]`. */
	green: number;
	/** Blue channel as an 8-bit integer in `[0, 255]`. */
	blue: number;
	/** Normalized opacity in `[0, 1]`. */
	alpha: number;
};

/**
 * Parses #rgb, #rgba, #rrggbb, or #rrggbbaa notation, with or without `#`.
 *
 * Short forms are expanded by duplicating each nibble, as required by CSS.
 * When no alpha pair is present, the opacity defaults to fully opaque.
 *
 * @param hex - Hexadecimal color string.
 * @returns The decoded channels and normalized alpha.
 *
 * @example
 * ```ts
 * parseHexColor("#0f8"); // { red: 0, green: 255, blue: 136, alpha: 1 }
 * parseHexColor("#0f8c"); // alpha: 0.8
 * ```
 */
export const parseHexColor = (hex: string): ParsedHexColor => {
	// Strip only the first `#`; malformed input is handled by the caller.
	let sanitizedHex = hex.replace("#", "");

	// Short notations (3 or 4 digits) are expanded nibble by nibble.
	if (sanitizedHex.length < 6) {
		sanitizedHex = [...sanitizedHex]
			.map((character) => character + character)
			.join("");
	}

	// Converts the two characters starting at `index` into an 8-bit integer.
	const parseChannel = (index: number) =>
		parseInt(sanitizedHex.slice(index, index + 2), 16);

	return {
		red: parseChannel(0),
		green: parseChannel(2),
		blue: parseChannel(4),
		// A seventh and eighth character encode the alpha byte.
		alpha: sanitizedHex.length > 6 ? parseChannel(6) / 255 : 1,
	};
};

/**
 * Formats a packed RGB value as an opaque hexadecimal color.
 *
 * @param rgbValue - Packed integer in `0xRRGGBB` form.
 * @returns A lowercase `#rrggbb` string, zero-padded to six digits.
 */
export const formatHex = (rgbValue: number): string =>
	// OR-ing with 1 << 24 guarantees a leading digit so `slice(1)` always
	// returns exactly six characters, including for very dark colors.
	`#${((1 << 24) | rgbValue).toString(16).slice(1)}`;

/**
 * Formats a packed RGB value with an appended hexadecimal alpha byte.
 *
 * @param rgbValue - Packed integer in `0xRRGGBB` form.
 * @param alpha - Normalized opacity in `[0, 1]`.
 * @returns A lowercase `#rrggbbaa` string.
 */
export const formatHexWithAlpha = (rgbValue: number, alpha: number): string =>
	// OR-ing with 256 zero-pads the alpha byte to two hexadecimal digits.
	`${formatHex(rgbValue)}${(Math.round(alpha * 255) | 256).toString(16).slice(1)}`;
