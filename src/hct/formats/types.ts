/**
 * Shared channel shapes for the color formats supported by the HCT module.
 *
 * Every type in this file describes a plain, serializable object. Channel
 * values are already converted into their public representation (for example,
 * encoded bytes for RGB and percentages for HSL), so they can be handed
 * directly to consumers or JSON serializers.
 *
 * @module formats/types
 */

/**
 * HCT coordinates represented as hue, chroma, and tone.
 *
 * - `h` is the CAM16 hue angle in degrees, in `[0, 360)`.
 * - `c` is the CAM16 chroma, non-negative.
 * - `t` is the CIE L* tone, in `[0, 100]`.
 */
export type HctChannels = { h: number; c: number; t: number };

/**
 * HSL channels represented as hue, saturation, and lightness.
 *
 * All three values are rounded integers: hue in degrees, saturation and
 * lightness as percentages.
 */
export type HslChannels = { h: number; s: number; l: number };

/** Encoded sRGB channels as 8-bit integers in the range `[0, 255]`. */
export type RgbChannels = { r: number; g: number; b: number };

/** Encoded sRGB channels plus a normalized alpha value in `[0, 1]`. */
export type RgbaChannels = RgbChannels & { a: number };

/** Normalized alpha followed by encoded sRGB channels. */
export type ArgbChannels = { a: number } & RgbChannels;

/** HSL channels plus a normalized alpha value in `[0, 1]`. */
export type HslaChannels = HslChannels & { a: number };
