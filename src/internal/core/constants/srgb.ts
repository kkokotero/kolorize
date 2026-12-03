/**
 * Precomputed sRGB and CIE L* constants.
 *
 * @module internal/core/constants/srgb
 */

/** CIE lightness threshold between the linear and cubic branches. */
export const EPSILON = 0.0088564516790356311;

/** CIE lightness scaling constant for the low-luminance branch. */
export const KAPPA = 903.2962962962963;

/** Exponent used by the sRGB transfer function. */
export const SRGB_GAMMA = 0.41666666666666669;

/** Red weight in the Rec. 709 relative-luminance formula. */
export const LUMA_R = 0.2126;

/** Green weight in the Rec. 709 relative-luminance formula. */
export const LUMA_G = 0.7152;

/** Blue weight in the Rec. 709 relative-luminance formula. */
export const LUMA_B = 0.0722;
