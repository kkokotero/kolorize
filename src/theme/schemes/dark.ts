import { Scheme } from "../scheme";
import type { ThemeColorInput, ThemePalettes } from "../types";

/** Default Material-inspired dark scheme. */
export class DarkScheme extends Scheme {
	constructor(seed: ThemeColorInput, palettes: ThemePalettes) {
		super(seed, "dark", palettes);
	}
}
