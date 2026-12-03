/**
 * Lazily renders HCT colors for tones of one hue and chroma.
 *
 * @module theme/tonal-palette
 */

import { Hct } from "../hct";
import { asHct } from "../internal/color";
import type { ThemeColorInput } from "./types";

/**
 * A memoized, on-demand tonal palette.
 *
 * Only requested tones are rendered. Repeated requests for a tone return the
 * same immutable HCT value.
 */
export class TonalPalette {
	readonly hue: number;
	readonly chroma: number;
	private readonly colors = new Map<number, Hct>();

	constructor(hue: number, chroma: number) {
		if (!Number.isFinite(hue) || !Number.isFinite(chroma)) {
			throw new RangeError("Palette hue and chroma must be finite numbers.");
		}
		this.hue = hue >= 0 && hue < 360 ? hue : ((hue % 360) + 360) % 360;
		this.chroma = Math.max(0, chroma);
	}

	/**
	 * Returns the color at a tone, clamped to `[0, 100]`.
	 *
	 * @param tone - CIE L* tone.
	 * @returns Memoized HCT color.
	 */
	getTone(tone: number): Hct {
		if (!Number.isFinite(tone)) {
			throw new RangeError("Palette tone must be a finite number.");
		}
		const normalizedTone = Math.min(100, Math.max(0, tone));
		const cached = this.colors.get(normalizedTone);
		if (cached !== undefined) return cached;

		const color = Hct.from(this.hue, this.chroma, normalizedTone);
		this.colors.set(normalizedTone, color);
		return color;
	}
}

/** Creates a tonal palette from an HCT color or hexadecimal seed. */
export function createTonalPalette(seed: ThemeColorInput): TonalPalette {
	const color = asHct(seed);
	return new TonalPalette(color.hue, color.chroma);
}
