/**
 * HCT gamut mapping and RGB rendering.
 *
 * @module internal/core/hct/rendering
 */

import { solveHct } from "./material-solver";

/** Renders HCT coordinates once, returning RGB and the resolved chroma. */
export function renderHctDetailed(
	hue: number,
	chroma: number,
	tone: number,
): { rgb: number; chroma: number } {
	const solved = solveHct(hue, chroma, tone);
	return {
		rgb: solved.argb & 0xffffff,
		chroma: solved.chroma,
	};
}
