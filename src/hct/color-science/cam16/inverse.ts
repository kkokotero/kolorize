/**
 * Inverse CAM16 appearance transform.
 *
 * Converts CAM16 lightness, chroma, and hue back into linear-light sRGB,
 * with reusable hue factors for iterative gamut searches.
 *
 * @module color-science/cam16/inverse
 */
import { DEG_TO_RAD } from "../matrix";
import { CAM16_VIEWING_CONDITIONS } from "../viewing-conditions";

// Destructure the constants once so repeated inverse conversions avoid
// property lookups on the namespace object.
const {
	baseFl,
	whitePointAW,
	chromaFactorKC,
	constantP1,
	backgroundNbb,
	surroundCc,
	backgroundFactorZ,
	combinedConeRgbMatrix,
} = CAM16_VIEWING_CONDITIONS;

/**
 * Reverses the CAM16 nonlinear response for one cone channel.
 *
 * The formula mirrors `CAM16_VIEWING_CONDITIONS.nonlinearResponse`. The
 * magnitude is clamped below `400` to avoid the singularity of the rational
 * response function, and the sign is restored after the inversion.
 *
 * @param value - Compressed cone response, possibly negative.
 * @returns The adapted cone response before compression.
 */
const inverseConeResponse = (value: number): number => {
	// Clamp the magnitude so `400 - magnitude` never reaches zero and the
	// power term stays finite.
	const magnitude = Math.min(Math.abs(value) / 1403, 399.9);

	return (
		((value < 0 ? -100 : 100) / baseFl) *
		((27.13 * magnitude) / (400 - magnitude)) ** (1 / 0.42)
	);
};

/** Hue-dependent factors reused by inverse CAM16 calculations. */
export type Cam16HueFactors = {
	/** Sine of the hue angle. */
	sinHue: number;
	/** Cosine of the hue angle. */
	cosHue: number;
	/** Eccentricity factor multiplied by the `p1` viewing constant. */
	p1: number;
};

/**
 * Precomputes inverse CAM16 terms that depend only on hue.
 *
 * The gamut solver calls the inverse transform many times with a fixed hue, so
 * computing these trigonometric terms once avoids redundant work.
 *
 * @param hue - Hue angle in degrees.
 * @returns The cached sine, cosine, and eccentricity term.
 */
export const createCam16HueFactors = (hue: number): Cam16HueFactors => {
	const hueRadians = hue * DEG_TO_RAD;

	// The eccentricity factor weights chroma differently around the hue circle.
	const eccentricityFactor = 0.25 * (Math.cos(hueRadians + 2) + 3.8);

	return {
		sinHue: Math.sin(hueRadians),
		cosHue: Math.cos(hueRadians),
		p1: eccentricityFactor * constantP1,
	};
};

/**
 * Converts CAM16 coordinates to linear sRGB and writes into a reusable buffer.
 *
 * The implementation inverts the forward model step by step:
 *
 * 1. Recover the opponent-color components from lightness and chroma.
 * 2. Solve for the adapted cone responses.
 * 3. Reverse the nonlinear response.
 * 4. Transform the cone responses back into linear RGB.
 *
 * Writing into a caller-provided buffer keeps the gamut search allocation-free.
 *
 * @param lightnessJ - CAM16 lightness in `[0, 100]`.
 * @param chromaC - CAM16 chroma.
 * @param hue - Hue angle in degrees.
 * @param targetBuffer - Array receiving the three linear-light RGB channels.
 * @param hueFactors - Optional precomputed hue-dependent factors.
 * @returns Nothing. The result is written into `targetBuffer`.
 */
export const inverseCam16ToBuffer = (
	lightnessJ: number,
	chromaC: number,
	hue: number,
	targetBuffer: number[],
	hueFactors = createCam16HueFactors(hue),
): void => {
	const { sinHue, cosHue, p1 } = hueFactors;

	// Normalize lightness and recover the intermediate `t` value that encodes
	// how far the color sits from the neutral axis.
	const normalizedLightness = lightnessJ / 100;
	const t =
		((lightnessJ ? chromaC / Math.sqrt(normalizedLightness) : 0) /
			chromaFactorKC) **
		(1 / 0.9);

	// Recover the achromatic response `p2` from the lightness inverse.
	const p2 =
		(whitePointAW *
			normalizedLightness ** (1 / (surroundCc * backgroundFactorZ))) /
		backgroundNbb;

	// Convert `t` and `p2` into the opponent-color components `a` and `b`.
	const gamma =
		(23 * (p2 + 0.305) * t) / (23 * p1 + 11 * t * cosHue + 108 * t * sinHue);
	const a = gamma * cosHue;
	const b = gamma * sinHue;

	// Invert the opponent combinations to obtain the adapted cone responses.
	const coneX = inverseConeResponse(460 * p2 + 451 * a + 288 * b);
	const coneY = inverseConeResponse(460 * p2 - 891 * a - 261 * b);
	const coneZ = inverseConeResponse(460 * p2 - 220 * a - 6300 * b);

	// Apply the combined cone-to-linear-RGB matrix, one output channel at a
	// time, into the reusable target buffer.
	for (let channel = 0; channel < 3; channel++) {
		targetBuffer[channel] =
			combinedConeRgbMatrix[channel]![0]! * coneX +
			combinedConeRgbMatrix[channel]![1]! * coneY +
			combinedConeRgbMatrix[channel]![2]! * coneZ;
	}
};
