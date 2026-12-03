/**
 * Derives tonal palettes and light/dark semantic color schemes.
 *
 * @module theme/create-theme
 */

import { asHct } from "../internal/color";
import { DarkScheme, LightScheme } from "./schemes";
import { TonalPalette } from "./tonal-palette";
import type {
	Theme,
	ThemeColorInput,
	ThemeOptions,
	ThemePalettes,
} from "./types";

/**
 * Generates Material-inspired tonal palettes and light/dark color schemes.
 *
 * Palettes are derived from the primary seed and rendered lazily as roles
 * request tones. Supply `paletteSeeds` to override selected palettes.
 *
 * @param seed - Primary HCT color or hexadecimal color.
 * @param options - Optional seeds for secondary, tertiary, neutral,
 * neutralVariant, and error palettes.
 * @returns Palettes and semantic color schemes.
 */
export function createTheme(
	seed: ThemeColorInput,
	options: ThemeOptions = {},
): Theme {
	const primary = asHct(seed);
	const chroma = primary.chroma;
	const overrides = options.paletteSeeds ?? {};
	const palettes: ThemePalettes = {
		primary: new TonalPalette(primary.hue, chroma),
		secondary:
			overrides.secondary !== undefined
				? createPaletteFromSeed(overrides.secondary)
				: new TonalPalette(primary.hue, Math.max(chroma - 32, chroma * 0.5)),
		tertiary:
			overrides.tertiary !== undefined
				? createPaletteFromSeed(overrides.tertiary)
				: new TonalPalette(primary.hue + 60, chroma),
		neutral:
			overrides.neutral !== undefined
				? createPaletteFromSeed(overrides.neutral)
				: new TonalPalette(primary.hue, Math.min(chroma / 12, 4)),
		neutralVariant:
			overrides.neutralVariant !== undefined
				? createPaletteFromSeed(overrides.neutralVariant)
				: new TonalPalette(primary.hue, Math.min(chroma / 6, 8)),
		error:
			overrides.error !== undefined
				? createPaletteFromSeed(overrides.error)
				: new TonalPalette(25, 84),
	};
	const light =
		options.scheme === undefined
			? new LightScheme(primary, palettes)
			: new options.scheme(primary, "light", palettes);
	const dark =
		options.scheme === undefined
			? new DarkScheme(primary, palettes)
			: new options.scheme(primary, "dark", palettes);

	return {
		palettes,
		schemes: { light, dark },
	};
}

function createPaletteFromSeed(seed: ThemeColorInput): TonalPalette {
	const color = asHct(seed);
	return new TonalPalette(color.hue, color.chroma);
}
