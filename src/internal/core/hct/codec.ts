/**
 * Packed ARGB encoding and decoding for HCT coordinates.
 *
 * @module internal/core/hct/codec
 */

import {
	clamp,
	linearizeByte,
	luminanceFromLinear,
	toneFromLuminance,
} from "../channels";
import { forwardCam16Linear } from "./cam16";
import { renderHctDetailed } from "./rendering";

const CHROMA_ROUNDING_TOLERANCE = 0.05;

/** Encodes HCT coordinates once, retaining the chroma that fits sRGB. */
export function encodeHctDetailed(
	hue: number,
	chroma: number,
	tone: number,
	alpha = 1,
): { argb: number; chroma: number } {
	const h = ((hue % 360) + 360) % 360;
	const c = Math.max(0, chroma);
	const t = clamp(tone, 0, 100);
	const alphaByte = clamp(Math.round(alpha * 255), 0, 255) & 255;
	const rendered = renderHctDetailed(h, c, t);
	return {
		argb: (alphaByte << 24) | rendered.rgb,
		chroma:
			c - rendered.chroma < CHROMA_ROUNDING_TOLERANCE
				? c
				: rendered.chroma,
	};
}

/** Encodes HCT coordinates as a packed ARGB integer. */
export function argbFromHct(
	hue: number,
	chroma: number,
	tone: number,
	alpha = 1,
): number {
	return encodeHctDetailed(hue, chroma, tone, alpha).argb;
}

/** Decodes packed ARGB into hue, chroma and CIE tone. */
export function decodeHctFromArgb(argb: number): {
	hue: number;
	chroma: number;
	tone: number;
} {
	const red = linearizeByte((argb >> 16) & 255);
	const green = linearizeByte((argb >> 8) & 255);
	const blue = linearizeByte(argb & 255);
	const [hue, chroma] = forwardCam16Linear(red, green, blue);
	return {
		hue,
		chroma,
		tone: toneFromLuminance(luminanceFromLinear(red, green, blue)),
	};
}

/** CAM16 hue of a packed ARGB color. */
export function hctHueFromArgb(argb: number): number {
	return decodeHctFromArgb(argb).hue;
}

/** CAM16 chroma of a packed ARGB color. */
export function hctChromaFromArgb(argb: number): number {
	return decodeHctFromArgb(argb).chroma;
}

/** CIE L* tone of a packed ARGB color. */
export function hctToneFromArgb(argb: number): number {
	const red = linearizeByte((argb >> 16) & 255);
	const green = linearizeByte((argb >> 8) & 255);
	const blue = linearizeByte(argb & 255);
	return toneFromLuminance(luminanceFromLinear(red, green, blue));
}
