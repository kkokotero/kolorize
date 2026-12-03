/**
 * HCT tonal palettes and semantic light/dark themes.
 *
 * @module theme
 */

export { createTheme } from "./create-theme";
export { Scheme } from "./scheme";
export {
	DarkScheme,
	LightScheme,
	SchemeCmf,
	SchemeContent,
	SchemeCool,
	SchemeExpressive,
	SchemeFidelity,
	SchemeFruitSalad,
	SchemeHighContrast,
	SchemeMonochrome,
	SchemeMuted,
	SchemeNeutral,
	SchemeRainbow,
	SchemeSoft,
	SchemeTonalSpot,
	SchemeVibrant,
	SchemeWarm,
} from "./schemes";
export { createTonalPalette, TonalPalette } from "./tonal-palette";
export type {
	Theme,
	ThemeColorInput,
	ThemeColorScheme,
	ThemeMode,
	ThemeOptions,
	ThemePaletteName,
	ThemePalettes,
	ThemePaletteSeeds,
	ThemeSchemeConstructor,
	ThemeSchemeVariant,
} from "./types";
