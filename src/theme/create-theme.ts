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
	ThemePaletteName,
} from "./types";

/**
 * Generates Material-inspired tonal palettes and light/dark color schemes.
 *
 * Palettes are derived from the primary seed and rendered lazily as roles
 * request tones. Use `paletteSeeds` to replace standard palettes and
 * `additionalPaletteSeeds` to add named palettes.
 *
 * @param seed - Primary HCT color or hexadecimal color.
 * @param options - Optional standard and additional palette seeds.
 * @returns Palettes and semantic color schemes.
 */
export function createTheme(
	seed: ThemeColorInput,
	options: ThemeOptions = {},
): Theme {
	const primary = asHct(seed);
	const chroma = primary.chroma;
	const overrides = options.paletteSeeds ?? {};
	const defaultPalettes = {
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
	} satisfies Record<ThemePaletteName, TonalPalette>;
	const palettes = Object.assign(
		Object.create(null) as typeof defaultPalettes &
			Record<string, TonalPalette>,
		defaultPalettes,
	);
	for (const [name, paletteSeed] of Object.entries(
		options.additionalPaletteSeeds ?? {},
	)) {
		if (Object.hasOwn(palettes, name)) {
			throw new TypeError(`Additional palette name "${name}" is reserved.`);
		}
		palettes[name] = createPaletteFromSeed(paletteSeed);
	}
	const sourceColors = (options.sourceColors ?? []).map(asHct);
	const light =
		options.scheme === undefined
			? new LightScheme(primary, palettes)
			: new options.scheme(primary, "light", palettes, sourceColors, options);
	const dark =
		options.scheme === undefined
			? new DarkScheme(primary, palettes)
			: new options.scheme(primary, "dark", palettes, sourceColors, options);

	return {
		palettes: light.palettes,
		schemes: { light, dark },
	};
}

/**
 * Creates a tonal palette from the hue and chroma of a seed color.
 *
 * @param seed - HCT color or hexadecimal seed.
 * @returns A new tonal palette.
 */
function createPaletteFromSeed(seed: ThemeColorInput): TonalPalette {
	const color = asHct(seed);
	return new TonalPalette(color.hue, color.chroma);
}
