/**
 * Public-internal HCT scalar API.
 *
 * @module internal/core/hct
 */

export { forwardCam16Linear } from "./cam16";
export {
	argbFromHct,
	decodeHctFromArgb,
	encodeHctDetailed,
	hctChromaFromArgb,
	hctHueFromArgb,
	hctToneFromArgb,
} from "./codec";
export type { HueFactors, Triple, Vertex } from "./types";
