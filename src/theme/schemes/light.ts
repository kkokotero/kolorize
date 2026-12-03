import { Scheme } from "../scheme";
import type { ThemeColorInput, ThemePalettes } from "../types";

/** Default Material-inspired light scheme. */
export class LightScheme extends Scheme {
	constructor(seed: ThemeColorInput, palettes: ThemePalettes) {
		super(seed, "light", palettes);
	}
}
