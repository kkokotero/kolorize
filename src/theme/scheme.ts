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
	private readonly scaledPalettes = new Map<string, TonalPalette>();
	private readonly renderedColors = new Map<string, Hct>();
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

	protected get isDark(): boolean {
		return this.mode === "dark";
	}

	protected get highestSurfaceTone(): number {
		return this.isDark ? 24 : 87;
	}

	protected get surfaceContrastChromaMultiplier(): number {
		return 0;
	}

	protected get tertiarySource(): Hct {
		return this.sourceColors[1] ?? this.seed;
	}

	protected palette(name: string, chromaMultiplier = 1): TonalPalette {
		const palette = this.palettes[name];
		if (palette === undefined) {
			throw new RangeError(`Unknown theme palette "${name}".`);
		}
		if (chromaMultiplier === 1) return palette;
		const key = `${name}:${chromaMultiplier}`;
		const cached = this.scaledPalettes.get(key);
		if (cached !== undefined) return cached;
		const scaled = new TonalPalette(
			palette.hue,
			palette.chroma * chromaMultiplier,
		);
		this.scaledPalettes.set(key, scaled);
		return scaled;
	}

	protected variantTone(name: string, tone: number, chromaMultiplier = 1): Hct {
		const normalizedTone = this.clamp(tone, 0, 100);
		const key = `${name}:${chromaMultiplier}:${normalizedTone}`;
		const cached = this.renderedColors.get(key);
		if (cached !== undefined) return cached;
		const color = this.palette(name, chromaMultiplier).getTone(normalizedTone);
		// The palette already returns a gamut-encoded color (packedArgb is final).
		// Return it directly to avoid redundant Hct object creation.
		this.renderedColors.set(key, color);
		return color;
	}

	protected findBestToneForChroma(
		palette: TonalPalette,
		startTone: number,
		decreaseTone: boolean,
	): number {
		let tone = startTone;
		let answer = tone;
		let bestChroma = palette.getTone(tone).chroma;
		while (bestChroma < palette.chroma) {
			if (tone < 0 || tone > 100) break;
			tone += decreaseTone ? -1 : 1;
			const candidateChroma = palette.getTone(tone).chroma;
			if (bestChroma < candidateChroma) {
				bestChroma = candidateChroma;
				answer = tone;
			}
		}
		return answer;
	}

	protected contrastTone(
		background: number,
		initialTone: number,
		ratio: number,
	): number {
		if (this.contrastRatio(background, initialTone) >= ratio)
			return initialTone;
		const lighter = this.lighterTone(background, ratio);
		const darker = this.darkerTone(background, ratio);
		const lighterRatio = this.contrastRatio(lighter, background);
		const darkerRatio = this.contrastRatio(darker, background);
		if (Math.round(background) < 60) {
			const negligibleDifference =
				Math.abs(lighterRatio - darkerRatio) < 0.1 &&
				lighterRatio < ratio &&
				darkerRatio < ratio;
			return lighterRatio >= ratio ||
				lighterRatio >= darkerRatio ||
				negligibleDifference
				? lighter
				: darker;
		}
		return darkerRatio >= ratio || darkerRatio >= lighterRatio
			? darker
			: lighter;
	}

	protected contrastRatio(toneA: number, toneB: number): number {
		const yA = this.yFromTone(this.clamp(toneA, 0, 100));
		const yB = this.yFromTone(this.clamp(toneB, 0, 100));
		return (Math.max(yA, yB) + 5) / (Math.min(yA, yB) + 5);
	}

	protected lighterTone(background: number, ratio: number): number {
		const backgroundY = this.yFromTone(background);
		const lighterY = ratio * (backgroundY + 5) - 5;
		const actualRatio = (lighterY + 5) / (backgroundY + 5);
		const tone = this.toneFromY(lighterY) + 0.4;
		return actualRatio < ratio && Math.abs(actualRatio - ratio) > 0.04
			? 100
			: tone < 0 || tone > 100
				? 100
				: tone;
	}

	protected darkerTone(background: number, ratio: number): number {
		const backgroundY = this.yFromTone(background);
		const darkerY = (backgroundY + 5) / ratio - 5;
		const actualRatio = (backgroundY + 5) / (darkerY + 5);
		const tone = this.toneFromY(darkerY) - 0.4;
		return actualRatio < ratio && Math.abs(actualRatio - ratio) > 0.04
			? 0
			: tone < 0 || tone > 100
				? 0
				: tone;
	}

	protected yFromTone(tone: number): number {
		return tone > 8
			? ((tone + 16) / 116) ** 3 * 100
			: (tone / (24389 / 27)) * 100;
	}

	protected toneFromY(y: number): number {
		const normalized = y / 100;
		const e = 216 / 24389;
		const kappa = 24389 / 27;
		const f =
			normalized > e ? Math.cbrt(normalized) : (kappa * normalized + 16) / 116;
		return 116 * f - 16;
	}

	protected clamp(value: number, minimum: number, maximum: number): number {
		return Math.min(maximum, Math.max(minimum, value));
	}

	protected adjustBackgroundTone(tone: number): number {
		return tone >= 57 ? this.clamp(tone, 65, 100) : this.clamp(tone, 0, 49);
	}

	protected toneDeltaPair(tone: number, referenceTone: number): number {
		const absoluteDelta = this.isDark ? -5 : 5;
		const relativeDelta = -absoluteDelta;
		return relativeDelta > 0
			? this.clamp(tone, referenceTone + relativeDelta, 100)
			: this.clamp(tone, 0, referenceTone + relativeDelta);
	}

	protected highestSurfaceContrastTone(
		paletteName: string,
		baseTone: number,
		ratio: number,
		chromaMultiplier = this.surfaceContrastChromaMultiplier,
	): Hct {
		const tone = this.contrastTone(this.highestSurfaceTone, baseTone, ratio);
		return this.variantTone(paletteName, tone, chromaMultiplier);
	}

	protected contrastRole(
		paletteName: string,
		baseTone: number,
		background: number,
		ratio: number,
		chromaMultiplier = 1,
	): Hct {
		return this.variantTone(
			paletteName,
			this.contrastTone(background, baseTone, ratio),
			chromaMultiplier,
		);
	}

	protected onRole(
		paletteName: string,
		backgroundRoleTone: number,
		ratio: number,
		chromaMultiplier = 1,
	): Hct {
		return this.contrastRole(
			paletteName,
			backgroundRoleTone,
			backgroundRoleTone,
			ratio,
			chromaMultiplier,
		);
	}

	protected tMaxC(
		name: string,
		lowerBound = 0,
		upperBound = 100,
		chromaMultiplier = 1,
	): number {
		const palette = this.palette(name, chromaMultiplier);
		return this.clamp(
			this.findBestToneForChroma(palette, 100, true),
			lowerBound,
			upperBound,
		);
	}

	protected tMinC(name: string, lowerBound = 0, upperBound = 100): number {
		return this.clamp(
			this.findBestToneForChroma(this.palette(name), 0, false),
			lowerBound,
			upperBound,
		);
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

	protected tone(palette: string, lightTone: number, darkTone: number): Hct {
		const tonalPalette = this.palettes[palette];
		if (tonalPalette === undefined) {
			throw new RangeError(`Unknown theme palette "${palette}".`);
		}

		return tonalPalette.getTone(this.mode === "light" ? lightTone : darkTone);
	}
}
