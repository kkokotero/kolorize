/**
 * sRGB transfer functions and CIE L* luminance conversions.
 *
 * The sRGB standard defines a piecewise transfer curve with a linear segment
 * near black and a power segment elsewhere. CIE L* defines a related piecewise
 * cube-root curve between relative luminance and perceptual lightness. Both
 * pairs of functions in this module are exact inverses of each other.
 *
 * @module color-science/srgb
 */

/** CIE lightness threshold separating the linear and cubic response branches. */
const EPSILON = 216 / 24389;

/** CIE lightness scaling constant used by the low-luminance branch. */
const KAPPA = 24389 / 27;

/**
 * Converts an 8-bit sRGB channel to its linear-light value.
 *
 * @param channelValue - Encoded channel in `[0, 255]`.
 * @returns The linear-light value in `[0, 1]`.
 */
export const linearizeSrgbChannel = (channelValue: number): number => {
	const normalized = channelValue / 255;

	// sRGB uses a linear segment near black and a power curve elsewhere.
	return normalized <= 0.04045
		? normalized / 12.92
		: ((normalized + 0.055) / 1.055) ** 2.4;
};

/**
 * Lookup table for the linear-light values of all 8-bit sRGB channel values.
 *
 * Only 256 possible byte values exist, so precomputing them turns the common
 * conversion into a single array lookup.
 */
const LINEARIZED_SRGB_BYTES = Float64Array.from(
	{ length: 256 },
	(_, channelValue) => linearizeSrgbChannel(channelValue),
);

/**
 * Converts an 8-bit sRGB channel to linear light using the precomputed table.
 *
 * @param channelValue - Encoded channel in `[0, 255]`.
 * @returns The linear-light value in `[0, 1]`.
 */
export const linearizeSrgbByte = (channelValue: number): number =>
	LINEARIZED_SRGB_BYTES[channelValue]!;

/**
 * Converts a linear-light channel to a rounded 8-bit sRGB value.
 *
 * @param linearValue - Linear-light channel value. Values outside `[0, 1]`
 * are clamped before encoding.
 * @returns The encoded channel as an integer in `[0, 255]`.
 */
export const gammaCompressSrgbChannel = (linearValue: number): number => {
	const clamped = Math.min(1, Math.max(0, linearValue));

	// Clamp before applying the piecewise sRGB transfer function.
	const compressed =
		clamped <= 0.0031308
			? 12.92 * clamped
			: 1.055 * clamped ** (1 / 2.4) - 0.055;
	return Math.round(255 * compressed);
};

/**
 * Converts relative luminance Y to CIE L* lightness.
 *
 * @param y - Relative luminance, normally in `[0, 1]`.
 * @returns CIE L* lightness, normally in `[0, 100]`.
 */
export const luminanceYToLightness = (y: number): number => {
	// Use the cubic-root branch above the CIE threshold and the linear branch
	// below it.
	const f = y > EPSILON ? Math.cbrt(y) : (KAPPA * y + 16) / 116;
	return 116 * f - 16;
};

/**
 * Converts CIE L* lightness to relative luminance Y.
 *
 * @param lightness - CIE L* lightness, normally in `[0, 100]`.
 * @returns Relative luminance.
 */
export const lightnessToLuminanceY = (lightness: number): number => {
	const f = (lightness + 16) / 116;
	const fCube = f * f * f;

	// Invert the same piecewise CIE function used by {@link luminanceYToLightness}.
	return fCube > EPSILON ? fCube : (116 * f - 16) / KAPPA;
};
