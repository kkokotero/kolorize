/**
 * Precomputed CAM16 constants for the fixed D65 / average-surround viewing
 * conditions used by HCT.
 *
 * All values are literals: no matrix multiplication or exponentiation happens
 * when the module is imported.
 *
 * @module internal/core/constants/cam16
 */

/** Degrees to radians. */
export const DEG_TO_RAD = 0.017453292519943295;

/** CAM16 matrix projecting linear sRGB onto cone responses (M16 · sRGB→XYZ). */
export const SRGB_TO_CONE = [
	0.30269915328759001, 0.60238031164329997, 0.070473463297379996,
	0.15374913599554005, 0.77736002827076001, 0.085359818549559999,
	0.027965700072019997, 0.14784523135458, 0.90895832236387997,
] as const;

/** CAM16 matrix projecting adapted cones back to linear sRGB. */
export const CONE_TO_RGB = [
	0.053347045393283901, -0.042749474945894754, -0.00028276355181858464,
	-0.010559546389341366, 0.021741677113265606, -0.0012610290834757332,
	0.000076231322865492272, -0.0022210966758576317, 0.011993328429254808,
] as const;

/** Per-cone chromatic adaptation multipliers. */
export const ADAPTATION = [
	1.02117770275752, 0.98630772942801237, 0.93396050828022992,
] as const;

/** Relative luminance of the reference white at CIE L* 50. */
export const WHITE_POINT_Y = 0.18418651851244416;

/** Luminance of the adapting field. */
export const ADAPTING_LUMINANCE = 11.725677948856951;

/** CAM16 background factor derived from the reference white. */
export const BACKGROUND_FACTOR_Z = 1.909169568483652;

/** CAM16 background normalization. */
export const BACKGROUND_NBB = 1.0169191804458757;

/** Average-surround coefficient. */
export const SURROUND_CC = 0.69;

/** Degree of chromatic adaptation. */
export const ADAPTATION_D = 0.84508963284921135;

/** CAM16 base nonlinear response. */
export const BASE_FL = 0.38848145378003529;

/** Achromatic response of the adapted reference white point. */
export const WHITE_POINT_AW = 29.980997194447337;

/** CAM16 chroma normalization factor. */
export const CHROMA_FACTOR_KC = 0.88345256704085917;

/** CAM16 radial-to-chroma constant. */
export const CONSTANT_P1 = 3911.2276170995219;
