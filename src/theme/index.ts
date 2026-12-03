/**
 * HCT tonal palettes and semantic light/dark themes.
 *
 * @module theme
 */

export { createTheme } from "./create-theme";
export { Scheme } from "./scheme";
export { DarkScheme, LightScheme } from "./schemes";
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
} from "./types";
