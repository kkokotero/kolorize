/**
 * Default Material-inspired dark scheme.
 *
 * @module theme/schemes/dark
 */

import { Scheme } from "../scheme";
import type { ThemeColorInput, ThemePalettes } from "../types";

/** Default Material-inspired dark scheme. */
export class DarkScheme extends Scheme {
	/**
	 * Creates the scheme for one appearance mode.
	 *
	 * @param seed - Primary color seed.
	 * @param palettes - Named tonal palettes.
	 */
	constructor(seed: ThemeColorInput, palettes: ThemePalettes) {
		super(seed, "dark", palettes);
	}
}
