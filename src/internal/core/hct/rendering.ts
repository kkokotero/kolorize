/**
 * HCT gamut mapping and RGB rendering.
 *
 * @module internal/core/hct/rendering
 */

import {
	clamp,
	gammaCompress,
	luminanceFromTone,
} from "../channels";
import {
	fitLightnessForY,
	hueFactors,
	isInGamut,
} from "./cam16";
import { solveGamutBoundary } from "./gamut";
import type { Triple } from "./types";

function resolveChromaAndTone(
	hue: number,
	chroma: number,
	targetY: number,
	buffer: Triple,
): { chroma: number; lightnessJ: number; rgbValue?: number } {
	if (chroma < 0.0001) {
		const gray = gammaCompress(targetY);
		return {
			chroma: 0,
			lightnessJ: Math.sqrt(targetY * 100) * 11,
			rgbValue: (gray << 16) | (gray << 8) | gray,
		};
	}
	const factors = hueFactors(hue);
	const initialJ = fitLightnessForY(chroma, targetY, factors, buffer);
	if (isInGamut(buffer)) {
		return { chroma, lightnessJ: initialJ };
	}
	const resolved = solveGamutBoundary(hue, targetY, buffer);
	if (resolved !== undefined) {
		const red = gammaCompress(buffer[0]!);
		const green = gammaCompress(buffer[1]!);
		const blue = gammaCompress(buffer[2]!);
		return {
			chroma: chroma - resolved < 0.05 ? chroma : resolved,
			lightnessJ: initialJ,
			rgbValue: (red << 16) | (green << 8) | blue,
		};
	}
	let low = 0;
	let high = chroma;
	for (let iteration = 0; iteration < 8; iteration++) {
		const midpoint = (low + high) / 2;
		fitLightnessForY(midpoint, targetY, factors, buffer, 2);
		if (isInGamut(buffer)) low = midpoint;
		else high = midpoint;
	}
	return {
		chroma: low,
		lightnessJ: fitLightnessForY(low, targetY, factors, buffer),
	};
}

function packBuffer(buffer: Triple): number {
	return (
		((gammaCompress(buffer[0]!) & 255) << 16) |
		((gammaCompress(buffer[1]!) & 255) << 8) |
		(gammaCompress(buffer[2]!) & 255)
	);
}

/** Renders HCT coordinates once, returning RGB and the resolved chroma. */
export function renderHctDetailed(
	hue: number,
	chroma: number,
	tone: number,
): { rgb: number; chroma: number } {
	const clampedTone = clamp(tone, 0, 100);
	if (clampedTone === 0 || clampedTone === 100) {
		return { rgb: clampedTone === 0 ? 0 : 0xffffff, chroma: 0 };
	}
	const buffer: Triple = [0, 0, 0];
	const resolved = resolveChromaAndTone(
		hue,
		chroma,
		luminanceFromTone(clampedTone),
		buffer,
	);
	return {
		rgb: resolved.rgbValue ?? packBuffer(buffer),
		chroma: resolved.chroma,
	};
}
