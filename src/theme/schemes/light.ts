/**
 * Default Material-inspired light scheme.
 *
 * @module theme/schemes/light
 */

import { Scheme } from "../scheme";
import type { ThemeColorInput, ThemePalettes } from "../types";

/** Default Material-inspired light scheme. */
export class LightScheme extends Scheme {
	/**
	 * Creates the scheme for one appearance mode.
	 *
	 * @param seed - Primary color seed.
	 * @param palettes - Named tonal palettes.
	 */
	constructor(seed: ThemeColorInput, palettes: ThemePalettes) {
		super(seed, "light", palettes);
	}
}
