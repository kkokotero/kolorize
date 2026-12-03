/**
 * Public types for palettes, schemes, and generated themes.
 *
 * @module theme/types
 */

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
	/**
	 * Appearance mode of the scheme.
	 */
	readonly mode: "light" | "dark";
	/**
	 * Primary role color for this scheme.
	 */
	readonly primary: Hct;
	/**
	 * Color used for content placed on the primary color.
	 */
	readonly onPrimary: Hct;
	/**
	 * Container color for the primary role.
	 */
	readonly primaryContainer: Hct;
	/**
	 * Color used for content placed on the primary container.
	 */
	readonly onPrimaryContainer: Hct;
	/**
	 * Primary color adapted for the inverse surface.
	 */
	readonly inversePrimary: Hct;
	/**
	 * Secondary role color for this scheme.
	 */
	readonly secondary: Hct;
	/**
	 * Color used for content placed on the secondary color.
	 */
	readonly onSecondary: Hct;
	/**
	 * Container color for the secondary role.
	 */
	readonly secondaryContainer: Hct;
	/**
	 * Color used for content placed on the secondary container.
	 */
	readonly onSecondaryContainer: Hct;
	/**
	 * Tertiary role color for this scheme.
	 */
	readonly tertiary: Hct;
	/**
	 * Color used for content placed on the tertiary color.
	 */
	readonly onTertiary: Hct;
	/**
	 * Container color for the tertiary role.
	 */
	readonly tertiaryContainer: Hct;
	/**
	 * Color used for content placed on the tertiary container.
	 */
	readonly onTertiaryContainer: Hct;
	/**
	 * Error role color for this scheme.
	 */
	readonly error: Hct;
	/**
	 * Color used for content placed on the error color.
	 */
	readonly onError: Hct;
	/**
	 * Container color for the error role.
	 */
	readonly errorContainer: Hct;
	/**
	 * Color used for content placed on the error container.
	 */
	readonly onErrorContainer: Hct;
	/**
	 * Background color of the scheme; matches the surface color.
	 */
	readonly background: Hct;
	/**
	 * Color used for content placed on the background.
	 */
	readonly onBackground: Hct;
	/**
	 * Surface color of the scheme.
	 */
	readonly surface: Hct;
	/**
	 * Color used for content placed on surfaces.
	 */
	readonly onSurface: Hct;
	/**
	 * Variant surface color used for differentiated surfaces.
	 */
	readonly surfaceVariant: Hct;
	/**
	 * Color used for content placed on variant surfaces.
	 */
	readonly onSurfaceVariant: Hct;
	/**
	 * Outline color used for dividers and borders.
	 */
	readonly outline: Hct;
	/**
	 * Lower-emphasis outline color.
	 */
	readonly outlineVariant: Hct;
	/**
	 * Color used for shadows.
	 */
	readonly shadow: Hct;
	/**
	 * Color used for scrims.
	 */
	readonly scrim: Hct;
	/**
	 * Surface color used on inverted surfaces.
	 */
	readonly inverseSurface: Hct;
	/**
	 * Content color used on inverted surfaces.
	 */
	readonly inverseOnSurface: Hct;
	/**
	 * Tint color applied to elevated surfaces.
	 */
	readonly surfaceTint: Hct;
	/**
	 * Dim surface color for the darkest surface tier.
	 */
	readonly surfaceDim: Hct;
	/**
	 * Bright surface color for the lightest surface tier.
	 */
	readonly surfaceBright: Hct;
	/**
	 * Lowest-elevation surface container color.
	 */
	readonly surfaceContainerLowest: Hct;
	/**
	 * Low-elevation surface container color.
	 */
	readonly surfaceContainerLow: Hct;
	/**
	 * Default surface container color.
	 */
	readonly surfaceContainer: Hct;
	/**
	 * High-elevation surface container color.
	 */
	readonly surfaceContainerHigh: Hct;
	/**
	 * Highest-elevation surface container color.
	 */
	readonly surfaceContainerHighest: Hct;
}

/** Generated standard and additional palettes with light/dark schemes. */
export interface Theme {
	/**
	 * Standard and additional palettes generated for the theme.
	 */
	readonly palettes: ThemePalettes;
	/**
	 * Light and dark semantic color schemes.
	 */
	readonly schemes: Readonly<{
		light: Scheme;
		dark: Scheme;
	}>;
}
