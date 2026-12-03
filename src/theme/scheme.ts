/**
 * Base class for light/dark semantic color schemes.
 *
 * Override a role getter to customize it while preserving the defaults for
 * all other roles.
 *
 * @module theme/scheme
 */

import { Hct } from "../hct";
import { asHct } from "../internal/color";
import { TonalPalette } from "./tonal-palette";
import type {
	ThemeColorInput,
	ThemeColorScheme,
	ThemeMode,
	ThemeOptions,
	ThemePaletteName,
	ThemePalettes,
} from "./types";

/** Base implementation shared by the default and custom theme schemes. */
export class Scheme implements ThemeColorScheme {
	readonly seed: Hct;
	private readonly basePalettes: ThemePalettes;
	private resolvedPalettes: ThemePalettes | undefined;
	protected readonly sourceColors: readonly Hct[];
	protected readonly options: ThemeOptions;

	constructor(
		seed: ThemeColorInput,
		readonly mode: ThemeMode,
		palettes: ThemePalettes,
		sourceColors: readonly Hct[] = [],
		options: ThemeOptions = {},
	) {
		this.seed = asHct(seed);
		this.basePalettes = palettes;
		this.sourceColors = [this.seed, ...sourceColors];
		this.options = options;
	}

	get palettes(): ThemePalettes {
		if (this.resolvedPalettes !== undefined) return this.resolvedPalettes;

		const definitions: Record<
			ThemePaletteName,
			readonly [hue: number, chroma: number] | undefined
		> = {
			primary: this.getPrimaryPaletteDefinition(),
			secondary: this.getSecondaryPaletteDefinition(),
			tertiary: this.getTertiaryPaletteDefinition(),
			neutral: this.getNeutralPaletteDefinition(),
			neutralVariant: this.getNeutralVariantPaletteDefinition(),
			error: this.getErrorPaletteDefinition(),
		};
		let palettes: Record<string, TonalPalette> | undefined;
		for (const name of Object.keys(definitions) as ThemePaletteName[]) {
			const definition = definitions[name];
			const seed =
				name === "primary" ? undefined : this.options.paletteSeeds?.[name];
			if (seed === undefined && definition === undefined) continue;

			palettes ??= Object.assign(
				Object.create(null) as Record<string, TonalPalette>,
				this.basePalettes,
			);
			if (seed !== undefined) {
				const color = asHct(seed);
				palettes[name] = new TonalPalette(color.hue, color.chroma);
			} else if (definition !== undefined) {
				palettes[name] = new TonalPalette(...definition);
			}
		}
		this.resolvedPalettes = (palettes ?? this.basePalettes) as ThemePalettes;
		return this.resolvedPalettes;
	}

	get primary(): Hct {
		return this.tone("primary", 40, 80);
	}

	get onPrimary(): Hct {
		return this.tone("primary", 100, 20);
	}

	get primaryContainer(): Hct {
		return this.tone("primary", 90, 30);
	}

	get onPrimaryContainer(): Hct {
		return this.tone("primary", 10, 90);
	}

	get inversePrimary(): Hct {
		return this.tone("primary", 80, 40);
	}

	get secondary(): Hct {
		return this.tone("secondary", 40, 80);
	}

	get onSecondary(): Hct {
		return this.tone("secondary", 100, 20);
	}

	get secondaryContainer(): Hct {
		return this.tone("secondary", 90, 30);
	}

	get onSecondaryContainer(): Hct {
		return this.tone("secondary", 10, 90);
	}

	get tertiary(): Hct {
		return this.tone("tertiary", 40, 80);
	}

	get onTertiary(): Hct {
		return this.tone("tertiary", 100, 20);
	}

	get tertiaryContainer(): Hct {
		return this.tone("tertiary", 90, 30);
	}

	get onTertiaryContainer(): Hct {
		return this.tone("tertiary", 10, 90);
	}

	get error(): Hct {
		return this.tone("error", 40, 80);
	}

	get onError(): Hct {
		return this.tone("error", 100, 20);
	}

	get errorContainer(): Hct {
		return this.tone("error", 90, 30);
	}

	get onErrorContainer(): Hct {
		return this.tone("error", 10, 90);
	}

	get background(): Hct {
		return this.tone("neutral", 99, 10);
	}

	get onBackground(): Hct {
		return this.tone("neutral", 10, 90);
	}

	get surface(): Hct {
		return this.tone("neutral", 98, 6);
	}

	get onSurface(): Hct {
		return this.tone("neutral", 10, 90);
	}

	get surfaceVariant(): Hct {
		return this.tone("neutralVariant", 90, 30);
	}

	get onSurfaceVariant(): Hct {
		return this.tone("neutralVariant", 30, 80);
	}

	get outline(): Hct {
		return this.tone("neutralVariant", 50, 60);
	}

	get outlineVariant(): Hct {
		return this.tone("neutralVariant", 80, 30);
	}

	get shadow(): Hct {
		return this.tone("neutral", 0, 0);
	}

	get scrim(): Hct {
		return this.tone("neutral", 0, 0);
	}

	get inverseSurface(): Hct {
		return this.tone("neutral", 20, 90);
	}

	get inverseOnSurface(): Hct {
		return this.tone("neutral", 95, 20);
	}

	get surfaceTint(): Hct {
		return this.tone("primary", 40, 80);
	}

	get surfaceDim(): Hct {
		return this.tone("neutral", 87, 6);
	}

	get surfaceBright(): Hct {
		return this.tone("neutral", 98, 24);
	}

	get surfaceContainerLowest(): Hct {
		return this.tone("neutral", 100, 4);
	}

	get surfaceContainerLow(): Hct {
		return this.tone("neutral", 96, 10);
	}

	get surfaceContainer(): Hct {
		return this.tone("neutral", 94, 12);
	}

	get surfaceContainerHigh(): Hct {
		return this.tone("neutral", 92, 17);
	}

	get surfaceContainerHighest(): Hct {
		return this.tone("neutral", 90, 22);
	}

	protected getPrimaryPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	protected getSecondaryPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	protected getTertiaryPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	protected getNeutralPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	protected getNeutralVariantPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	protected getErrorPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}


	protected tone(
		palette: string,
		lightTone: number,
		darkTone: number,
	): Hct {
		const tonalPalette = this.palettes[palette];
		if (tonalPalette === undefined) {
			throw new RangeError(`Unknown theme palette "${palette}".`);
		}

		return tonalPalette.getTone(this.mode === "light" ? lightTone : darkTone);
	}
}
