/**
 * Barrel module for the CAM16 appearance model.
 *
 * The forward transform converts sRGB into CAM16 hue and chroma, while the
 * inverse transform converts CAM16 coordinates back into linear sRGB. The
 * hue-factor helpers let callers cache the hue-dependent part of the inverse
 * transform during iterative gamut searches.
 *
 * @module color-science/cam16
 */

/** Hue extraction and full forward conversion helpers. */
export {
	cam16HueFromLinear,
	forwardCam16,
	forwardCam16Linear,
} from "./forward";

/** Inverse conversion helpers and their cached hue factors. */
export {
	createCam16HueFactors,
	inverseCam16ToBuffer,
	type Cam16HueFactors,
} from "./inverse";
