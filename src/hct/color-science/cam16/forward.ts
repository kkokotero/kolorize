/**
 * Forward CAM16 appearance transform.
 *
 * Converts linear-light sRGB into CAM16 hue and chroma using the fixed
 * viewing conditions shared by the HCT implementation.
 *
 * @module color-science/cam16/forward
 */
import { DEG_TO_RAD, SRGB_TO_CONE_MATRIX } from "../matrix";
import { linearizeSrgbByte } from "../srgb";
import { CAM16_VIEWING_CONDITIONS } from "../viewing-conditions";

// Destructure the constants once so the hot paths avoid repeated property
// lookups on the namespace object.
const {
	degreeOfAdaptationVector,
	whitePointAW,
	nonlinearResponse,
	chromaFactorKC,
	constantP1,
	backgroundNbb,
	surroundCc,
	backgroundFactorZ,
} = CAM16_VIEWING_CONDITIONS;

/**
 * Converts 8-bit sRGB channels to CAM16 hue and chroma coordinates.
 *
 * @param red - Red channel in `[0, 255]`.
 * @param green - Green channel in `[0, 255]`.
 * @param blue - Blue channel in `[0, 255]`.
 * @returns A tuple of `[hue, chroma]`, with hue in degrees in `[0, 360)`.
 */
export const forwardCam16 = (
	red: number,
	green: number,
	blue: number,
): [number, number] => {
	// CAM16 calculations operate on linear-light values rather than encoded
	// sRGB, so decode the bytes through the lookup table first.
	const linearR = linearizeSrgbByte(red);
	const linearG = linearizeSrgbByte(green);
	const linearB = linearizeSrgbByte(blue);
	return forwardCam16Linear(linearR, linearG, linearB);
};

/**
 * Converts linear-light sRGB channels to CAM16 hue and chroma coordinates.
 *
 * The pipeline mirrors the CAM16 specification:
 *
 * 1. Transform linear RGB into cone-like responses.
 * 2. Apply chromatic adaptation and the nonlinear response.
 * 3. Derive opponent-color components and the hue angle.
 * 4. Compute lightness `J` and chroma `C` from the viewing conditions.
 *
 * @param linearR - Linear-light red channel.
 * @param linearG - Linear-light green channel.
 * @param linearB - Linear-light blue channel.
 * @returns A tuple of `[hue, chroma]`, with hue in degrees in `[0, 360)`.
 */
export const forwardCam16Linear = (
	linearR: number,
	linearG: number,
	linearB: number,
): [number, number] => {
	// Step 1: project linear RGB onto the CAM16 cone-response basis.
	const cone0 =
		SRGB_TO_CONE_MATRIX[0][0] * linearR +
		SRGB_TO_CONE_MATRIX[0][1] * linearG +
		SRGB_TO_CONE_MATRIX[0][2] * linearB;
	const cone1 =
		SRGB_TO_CONE_MATRIX[1][0] * linearR +
		SRGB_TO_CONE_MATRIX[1][1] * linearG +
		SRGB_TO_CONE_MATRIX[1][2] * linearB;
	const cone2 =
		SRGB_TO_CONE_MATRIX[2][0] * linearR +
		SRGB_TO_CONE_MATRIX[2][1] * linearG +
		SRGB_TO_CONE_MATRIX[2][2] * linearB;

	// Step 2: apply chromatic adaptation and the nonlinear response for each
	// cone channel.
	const a0 = nonlinearResponse(degreeOfAdaptationVector[0] * cone0 * 100);
	const a1 = nonlinearResponse(degreeOfAdaptationVector[1] * cone1 * 100);
	const a2 = nonlinearResponse(degreeOfAdaptationVector[2] * cone2 * 100);

	// Step 3: combine the adapted responses into opponent-color components.
	const redGreenComponent = (11 * a0 - 12 * a1 + a2) / 11;
	const yellowBlueComponent = (a0 + a1 - 2 * a2) / 9;

	// Derive hue from the opponent-color axes and normalize it to [0, 360).
	let hue = Math.atan2(yellowBlueComponent, redGreenComponent) / DEG_TO_RAD;
	if (hue < 0) hue += 360;

	// Step 4: compute CAM16 lightness and chroma using the configured viewing
	// conditions.
	const lightnessJ =
		100 *
		Math.max(
			0,
			(((40 * a0 + 20 * a1 + a2) / 20) * backgroundNbb) / whitePointAW,
		) **
			(surroundCc * backgroundFactorZ);

	// The eccentricity factor makes chroma depend on hue; angles below 20.14
	// degrees are shifted to avoid a discontinuity in the cosine term.
	const adjustedHueForEccentricity =
		(hue < 20.14 ? hue + 360 : hue) * DEG_TO_RAD;
	const eccentricityFactor =
		0.25 * (Math.cos(adjustedHueForEccentricity + 2) + 3.8);

	// The radial component measures the distance from the neutral axis.
	const radialComponent =
		(constantP1 *
			eccentricityFactor *
			Math.hypot(redGreenComponent, yellowBlueComponent)) /
		((20 * a0 + 20 * a1 + 21 * a2) / 20 + 0.305);

	// Convert the radial component into CAM16 chroma.
	const chromaC =
		radialComponent ** 0.9 * chromaFactorKC * Math.sqrt(lightnessJ / 100);

	return [hue, chromaC];
};

/**
 * Calculates the CAM16 hue of linear-light sRGB channels.
 *
 * This is a reduced version of {@link forwardCam16Linear} that skips the
 * lightness and chroma computations. It is used by the gamut boundary search,
 * where only the hue of a candidate point is needed.
 *
 * @param linearR - Linear-light red channel.
 * @param linearG - Linear-light green channel.
 * @param linearB - Linear-light blue channel.
 * @returns The CAM16 hue in degrees in `[0, 360)`.
 */
export const cam16HueFromLinear = (
	linearR: number,
	linearG: number,
	linearB: number,
): number => {
	// Project onto the cone basis.
	const cone0 =
		SRGB_TO_CONE_MATRIX[0][0] * linearR +
		SRGB_TO_CONE_MATRIX[0][1] * linearG +
		SRGB_TO_CONE_MATRIX[0][2] * linearB;
	const cone1 =
		SRGB_TO_CONE_MATRIX[1][0] * linearR +
		SRGB_TO_CONE_MATRIX[1][1] * linearG +
		SRGB_TO_CONE_MATRIX[1][2] * linearB;
	const cone2 =
		SRGB_TO_CONE_MATRIX[2][0] * linearR +
		SRGB_TO_CONE_MATRIX[2][1] * linearG +
		SRGB_TO_CONE_MATRIX[2][2] * linearB;

	// Adapt and compress each cone response.
	const response0 = nonlinearResponse(
		degreeOfAdaptationVector[0] * cone0 * 100,
	);
	const response1 = nonlinearResponse(
		degreeOfAdaptationVector[1] * cone1 * 100,
	);
	const response2 = nonlinearResponse(
		degreeOfAdaptationVector[2] * cone2 * 100,
	);

	// Collapse the responses into opponent axes and derive the angle.
	const redGreen = (11 * response0 - 12 * response1 + response2) / 11;
	const yellowBlue = (response0 + response1 - 2 * response2) / 9;
	const hue = Math.atan2(yellowBlue, redGreen) / DEG_TO_RAD;

	return hue < 0 ? hue + 360 : hue;
};
