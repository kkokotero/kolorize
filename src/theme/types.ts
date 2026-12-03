import type { Hct } from "../hct";
import type { ColorInput } from "../internal/types";
import type { Scheme } from "./scheme";
import type { TonalPalette } from "./tonal-palette";

/** Color inputs accepted as theme seeds. */
export type ThemeColorInput = ColorInput;

/** Built-in palette strategies inspired by `@panmdaa/colors`. */
export type ThemeSchemeVariant =
	| "monochrome"
	| "neutral"
	| "tonal-spot"
	| "vibrant"
	| "expressive"
	| "fidelity"
	| "content"
	| "rainbow"
	| "fruit-salad"
	| "cmf"
	| "soft"
	| "muted"
	| "warm"
	| "cool"
	| "high-contrast";

/** Palettes generated for a theme. */
export type ThemePaletteName =
	| "primary"
	| "secondary"
	| "tertiary"
	| "neutral"
	| "neutralVariant"
	| "error";

/** Optional source colors for palettes derived from the primary seed. */
export type ThemePaletteSeeds = Partial<
	Record<Exclude<ThemePaletteName, "primary">, ThemeColorInput>
>;

/** Appearance mode assigned to a scheme instance. */
export type ThemeMode = "light" | "dark";

/** Named palettes made available to both schemes and custom role getters. */
export type ThemePalettes = Readonly<
	Record<ThemePaletteName, TonalPalette> & Record<string, TonalPalette>
>;

/** Constructor accepted to customize both generated appearance schemes. */
export type ThemeSchemeConstructor = new (
	seed: ThemeColorInput,
	mode: ThemeMode,
	palettes: ThemePalettes,
	sourceColors?: readonly Hct[],
	options?: ThemeOptions,
) => Scheme;

/** Options for deriving a theme from its primary seed. */
export interface ThemeOptions {
	/** Replace the default seeds for selected non-primary palettes. */
	paletteSeeds?: ThemePaletteSeeds;
	/** Add named palettes alongside the standard palettes. */
	additionalPaletteSeeds?: Readonly<Record<string, ThemeColorInput>>;
	/** Additional source colors used by schemes that support multiple sources. */
	sourceColors?: readonly ThemeColorInput[];
	/** Scheme class used for both modes; override only the role getters needed. */
	scheme?: ThemeSchemeConstructor;
}

/** Semantic color roles for one appearance mode. */
export interface ThemeColorScheme {
	readonly mode: "light" | "dark";
	readonly primary: Hct;
	readonly onPrimary: Hct;
	readonly primaryContainer: Hct;
	readonly onPrimaryContainer: Hct;
	readonly inversePrimary: Hct;
	readonly secondary: Hct;
	readonly onSecondary: Hct;
	readonly secondaryContainer: Hct;
	readonly onSecondaryContainer: Hct;
	readonly tertiary: Hct;
	readonly onTertiary: Hct;
	readonly tertiaryContainer: Hct;
	readonly onTertiaryContainer: Hct;
	readonly error: Hct;
	readonly onError: Hct;
	readonly errorContainer: Hct;
	readonly onErrorContainer: Hct;
	readonly background: Hct;
	readonly onBackground: Hct;
	readonly surface: Hct;
	readonly onSurface: Hct;
	readonly surfaceVariant: Hct;
	readonly onSurfaceVariant: Hct;
	readonly outline: Hct;
	readonly outlineVariant: Hct;
	readonly shadow: Hct;
	readonly scrim: Hct;
	readonly inverseSurface: Hct;
	readonly inverseOnSurface: Hct;
	readonly surfaceTint: Hct;
	readonly surfaceDim: Hct;
	readonly surfaceBright: Hct;
	readonly surfaceContainerLowest: Hct;
	readonly surfaceContainerLow: Hct;
	readonly surfaceContainer: Hct;
	readonly surfaceContainerHigh: Hct;
	readonly surfaceContainerHighest: Hct;
}

/** Generated standard and additional palettes with light/dark schemes. */
export interface Theme {
	readonly palettes: ThemePalettes;
	readonly schemes: Readonly<{
		light: Scheme;
		dark: Scheme;
	}>;
}
