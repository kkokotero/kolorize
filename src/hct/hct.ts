/**
 * Immutable HCT color value object.
 *
 * This module contains the public {@link Hct} class, which stores hue, chroma,
 * tone, and opacity and converts lazily to every supported color format. The
 * class is the main entry point of the package.
 *
 * @module hct
 */

import { forwardCam16 } from "./color-science/cam16";
import {
	linearizeSrgbByte,
	lightnessToLuminanceY,
	luminanceYToLightness,
} from "./color-science/srgb";
import { normalizeHct } from "./coordinates";
import { formatHex, formatHexWithAlpha, parseHexColor } from "./formats/hex";
import { unpackHsl } from "./formats/hsl";
import { unpackArgb, unpackRgb, unpackRgba } from "./formats/packed-rgb";
import {
	serializeColorFormats,
	type HctFormatSet,
} from "./formats/serialization";
import type {
	ArgbChannels,
	HctChannels,
	HslaChannels,
	HslChannels,
	RgbChannels,
	RgbaChannels,
} from "./formats/types";
import { resolveChromaAndTone, TEMP_RGB_BUFFER } from "./gamut/solver";
import { renderHctRgb } from "./rendering";

/**
 * Represents a color in HCT and exposes lazily computed color-format objects.
 *
 * Instances are immutable: every property is read-only and methods that change
 * a coordinate return a new instance. HCT coordinates are stored exactly as
 * requested, while the sRGB conversion is deferred until a format getter is
 * accessed and then cached as a packed `0xRRGGBB` integer.
 *
 * Use one of the static factories to create an instance:
 *
 * - {@link Hct.from} for direct HCT coordinates.
 * - {@link Hct.rgb} for 8-bit sRGB channels.
 * - {@link Hct.hex} for hexadecimal strings.
 * - {@link Hct.argb} for packed ARGB integers.
 *
 * @example
 * ```ts
 * const color = Hct.from(200, 40, 60);
 *
 * console.log(color.hct); // { h: 200, c: 40, t: 60 }
 * console.log(color.toString()); // opaque hex string
 * ```
 */
export class Hct {
	/**
	 * @param hue - Hue angle in degrees.
	 * @param chroma - Perceived colorfulness in CAM16 units.
	 * @param tone - CIE L* tone on a scale from 0 to 100.
	 * @param alpha - Opacity on a scale from 0 to 1.
	 * @param rgbCache - Optional precomputed packed RGB value in `0xRRGGBB`
	 * form, used by factories that already know the exact source bytes.
	 * @param lightnessJ - Optional CAM16 lightness corresponding to `tone`.
	 * When present, rendering can skip the gamut search.
	 */
	private constructor(
		/** Hue angle in degrees. */
		readonly hue: number,
		/** Perceived colorfulness in CAM16 units. */
		readonly chroma: number,
		/** CIE L* tone on a scale from 0 to 100. */
		readonly tone: number,
		/** Opacity on a scale from 0 to 1. */
		readonly alpha = 1,
		rgbCache?: number,
		private readonly lightnessJ?: number,
	) {
		this.rgbCache = rgbCache;
	}

	/**
	 * Packed RGB channels, computed on demand or initialized from exact source
	 * channels.
	 *
	 * `undefined` means the value has not been computed yet. Once computed, the
	 * packed integer is reused by every getter.
	 */
	private rgbCache: number | undefined;

	/**
	 * Creates a color from HCT coordinates, reducing chroma when needed for
	 * sRGB.
	 *
	 * Inputs are normalized first: hue wraps into `[0, 360)`, chroma is floored
	 * at zero, and tone is clamped to `[0, 100]`. For intermediate tones the
	 * solver finds the largest chroma that fits inside the sRGB gamut while
	 * preserving the requested tone.
	 *
	 * @param hue - Hue angle in degrees. Values outside `[0, 360)` are wrapped.
	 * @param chroma - Requested CAM16 chroma. Non-negative values are expected
	 * and out-of-gamut values are reduced automatically.
	 * @param tone - CIE L* tone in `[0, 100]`.
	 * @param alpha - Opacity in `[0, 1]`. Defaults to fully opaque.
	 * @returns A new HCT color.
	 *
	 * @example
	 * ```ts
	 * const color = Hct.from(120, 60, 50);
	 * ```
	 */
	static from(hue: number, chroma: number, tone: number, alpha = 1): Hct {
		const coordinates = normalizeHct(hue, chroma, tone);

		// Exact endpoint tones do not require a CAM16 gamut search: black and
		// white have no chroma and their linear RGB values are known.
		if (coordinates.t === 0 || coordinates.t === 100) {
			return new Hct(coordinates.h, 0, coordinates.t, alpha);
		}

		// Convert the perceptual tone into the relative luminance used by the
		// gamut solver.
		const targetY = lightnessToLuminanceY(coordinates.t);
		const resolved = resolveChromaAndTone(
			coordinates.h,
			coordinates.c,
			targetY,
			TEMP_RGB_BUFFER,
		);

		return new Hct(
			coordinates.h,
			resolved.chroma,
			coordinates.t,
			alpha,
			resolved.rgbValue,
			resolved.lightnessJ,
		);
	}

	/**
	 * Creates a color from 8-bit sRGB channels while preserving the source
	 * channels.
	 *
	 * Channels are clamped and rounded to valid bytes before conversion. The
	 * original byte triplet is cached so that reading `rgb` or `hex` returns the
	 * exact value that was supplied, even when the round trip through CAM16
	 * would otherwise introduce a one-byte difference.
	 *
	 * @param red - Red channel, clamped to `[0, 255]` and rounded.
	 * @param green - Green channel, clamped to `[0, 255]` and rounded.
	 * @param blue - Blue channel, clamped to `[0, 255]` and rounded.
	 * @param alpha - Opacity in `[0, 1]`. Defaults to fully opaque.
	 * @returns A new HCT color.
	 */
	static rgb(red: number, green: number, blue: number, alpha = 1): Hct {
		// Clamp and round channels so cached source RGB is always a valid byte
		// triplet, even when the caller supplies fractional or out-of-range
		// values.
		const clampedRed = Math.round(Math.min(255, Math.max(0, red)));
		const clampedGreen = Math.round(Math.min(255, Math.max(0, green)));
		const clampedBlue = Math.round(Math.min(255, Math.max(0, blue)));

		// Derive the perceptual hue and chroma from the encoded channels.
		const [hue, chroma] = forwardCam16(clampedRed, clampedGreen, clampedBlue);

		// Tone is derived from relative luminance using the linear-light
		// channels, which matches the CIE L* definition used by HCT.
		const linearRed = linearizeSrgbByte(clampedRed);
		const linearGreen = linearizeSrgbByte(clampedGreen);
		const linearBlue = linearizeSrgbByte(clampedBlue);
		const luminanceY =
			0.2126 * linearRed + 0.7152 * linearGreen + 0.0722 * linearBlue;

		return new Hct(
			hue,
			chroma,
			luminanceYToLightness(luminanceY),
			alpha,
			// Pack the original bytes so exact RGB round trips are preserved.
			(clampedRed << 16) | (clampedGreen << 8) | clampedBlue,
		);
	}

	/**
	 * Creates a color from `#rgb`, `#rgba`, `#rrggbb`, or `#rrggbbaa` notation.
	 *
	 * The leading `#` is optional. Short forms are expanded by duplicating each
	 * digit, and the alpha pair, when present, is interpreted as a byte and
	 * normalized to `[0, 1]`.
	 *
	 * @param hex - Hexadecimal color string.
	 * @returns A new HCT color.
	 */
	static hex(hex: string): Hct {
		const { red, green, blue, alpha } = parseHexColor(hex);
		return Hct.rgb(red, green, blue, alpha);
	}

	/**
	 * Creates a color from a packed unsigned ARGB integer.
	 *
	 * @param argbValue - Packed integer in `0xAARRGGBB` form.
	 * @returns A new HCT color.
	 *
	 * @example
	 * ```ts
	 * const color = Hct.argb(0xff336699); // fully opaque #336699
	 * ```
	 */
	static argb(argbValue: number): Hct {
		// Extract the packed alpha and RGB bytes before using the shared RGB
		// factory. Unsigned shifts keep the alpha byte in the range 0-255.
		const alpha = ((argbValue >>> 24) & 255) / 255;
		const red = (argbValue >> 16) & 255;
		const green = (argbValue >> 8) & 255;
		const blue = argbValue & 255;
		return Hct.rgb(red, green, blue, alpha);
	}

	/**
	 * Creates a new color with the specified HCT coordinates or opacity
	 * overrides.
	 *
	 * Omitted fields inherit the current value. Because the result goes through
	 * {@link Hct.from}, changing tone or chroma may reduce chroma to keep the
	 * color inside the sRGB gamut.
	 *
	 * @param overrides - Partial coordinates. `h`, `c`, and `t` are HCT values;
	 * `a` is the normalized opacity.
	 * @returns A new HCT color; the receiver is not modified.
	 *
	 * @example
	 * ```ts
	 * const lighter = color.with({ t: 80 });
	 * const transparent = color.with({ a: 0.5 });
	 * ```
	 */
	with(overrides: { h?: number; c?: number; t?: number; a?: number }): Hct {
		return Hct.from(
			overrides.h ?? this.hue,
			overrides.c ?? this.chroma,
			overrides.t ?? this.tone,
			overrides.a ?? this.alpha,
		);
	}

	/**
	 * Computes the encoded sRGB channels on first access and reuses them
	 * afterward.
	 *
	 * This lazy cache keeps instance creation cheap for colors that are only
	 * manipulated in HCT space and never rendered. When a CAM16 lightness was
	 * already solved during creation, it is passed to the renderer to avoid a
	 * second gamut search.
	 *
	 * @returns The packed `0xRRGGBB` value.
	 */
	private get rgbValue(): number {
		if (this.rgbCache === undefined) {
			this.rgbCache = renderHctRgb(
				this.hue,
				this.chroma,
				this.tone,
				this.lightnessJ,
			);
		}
		return this.rgbCache;
	}

	/**
	 * Returns alpha and RGB channels as an object, with alpha encoded from 0 to
	 * 255.
	 *
	 * @returns The `a`, `r`, `g`, and `b` channel object.
	 */
	get argb(): ArgbChannels {
		return unpackArgb(this.rgbValue, this.alpha);
	}

	/**
	 * Returns the opaque hexadecimal representation as an object.
	 *
	 * @returns An object whose `hex` field is a `#rrggbb` string.
	 */
	get hex(): { hex: string } {
		return { hex: formatHex(this.rgbValue) };
	}

	/**
	 * Returns the hexadecimal representation including the alpha byte as an
	 * object.
	 *
	 * @returns An object whose `hexa` field is a `#rrggbbaa` string.
	 */
	get hexa(): { hexa: string } {
		return { hexa: formatHexWithAlpha(this.rgbValue, this.alpha) };
	}

	/**
	 * Returns the opaque sRGB channels as an object.
	 *
	 * @returns The `r`, `g`, and `b` channels as bytes in `[0, 255]`.
	 */
	get rgb(): RgbChannels {
		return unpackRgb(this.rgbValue);
	}

	/**
	 * Returns sRGB channels and normalized alpha as an object.
	 *
	 * @returns The `r`, `g`, and `b` bytes plus a normalized `a` value rounded
	 * to three decimal places.
	 */
	get rgba(): RgbaChannels {
		return unpackRgba(this.rgbValue, this.alpha);
	}

	/**
	 * Returns the HSL channels as an object.
	 *
	 * @returns Rounded hue in degrees plus saturation and lightness percentages.
	 */
	get hsl(): HslChannels {
		return unpackHsl(this.rgbValue);
	}

	/**
	 * Returns the HSL channels and normalized alpha as an object.
	 *
	 * @returns The HSL channels plus a normalized `a` value rounded to three
	 * decimal places.
	 */
	get hsla(): HslaChannels {
		return { ...this.hsl, a: Number(this.alpha.toFixed(3)) };
	}

	/**
	 * Returns the HCT coordinates as an object.
	 *
	 * @returns The requested `h`, `c`, and `t` values. When chroma was reduced
	 * to fit the gamut, the reduced value is reported.
	 */
	get hct(): HctChannels {
		return { h: this.hue, c: this.chroma, t: this.tone };
	}

	/**
	 * Returns a hexadecimal string, including alpha only when the color is
	 * translucent.
	 *
	 * @returns `#rrggbb` for opaque colors, `#rrggbbaa` otherwise.
	 */
	toString(): string {
		return this.alpha < 1 ? this.hexa.hexa : this.hex.hex;
	}

	/**
	 * Serializes all supported color formats as separate objects.
	 *
	 * @returns A plain object containing every format getter, suitable for
	 * `JSON.stringify`.
	 */
	toJSON(): HctFormatSet {
		return serializeColorFormats(this);
	}
}
