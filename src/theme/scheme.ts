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
import {
	clamp,
	luminanceFromTone,
	toneFromLuminance,
} from "../internal/core/channels";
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
	/**
	 * Primary color used to derive the scheme.
	 */
	readonly seed: Hct;
	/**
	 * Named tonal palettes supplied by the theme.
	 */
	private readonly basePalettes: ThemePalettes;
	/**
	 * Memoized palettes with a chroma multiplier applied.
	 */
	private readonly scaledPalettes = new Map<string, TonalPalette>();
	/**
	 * Memoized colors keyed by palette, multiplier, and tone.
	 */
	private readonly renderedColors = new Map<string, Hct>();
	/**
	 * Lazily resolved palette set, including variant overrides.
	 */
	private resolvedPalettes: ThemePalettes | undefined;
	/**
	 * Additional source colors, with the seed as the first entry.
	 */
	protected readonly sourceColors: readonly Hct[];
	/**
	 * Options that customize the generated palettes.
	 */
	protected readonly options: ThemeOptions;

	/**
	 * Creates a scheme for one appearance mode.
	 *
	 * @param seed - Primary color used to derive the palettes.
	 * @param mode - Appearance mode of the scheme.
	 * @param palettes - Named tonal palettes shared by both modes.
	 * @param sourceColors - Additional source colors used by multi-source schemes.
	 * @param options - Optional palette seeds and scheme overrides.
	 */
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

	/**
	 * Whether this scheme renders the dark appearance.
	 */
	protected get isDark(): boolean {
		return this.mode === "dark";
	}

	/**
	 * Tone of the highest-elevation surface used as a contrast reference.
	 */
	protected get highestSurfaceTone(): number {
		return this.isDark ? 24 : 87;
	}

	/**
	 * Chroma multiplier applied to neutral surfaces when measuring contrast.
	 */
	protected get surfaceContrastChromaMultiplier(): number {
		return 0;
	}

	/**
	 * Additional source color used for the tertiary palette, or the seed when none is available.
	 */
	protected get tertiarySource(): Hct {
		return this.sourceColors[1] ?? this.seed;
	}

	/**
	 * Returns a named palette, optionally with its chroma scaled.
	 *
	 * @param name - Name of the palette to retrieve.
	 * @param chromaMultiplier - Factor applied to the palette chroma. Defaults to `1`.
	 * @returns The requested palette.
	 * @throws {RangeError} When the palette name is unknown.
	 */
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

	/**
	 * Returns a cached color from a palette at a given tone.
	 *
	 * @param name - Name of the palette to sample.
	 * @param tone - CIE L* tone, clamped to `[0, 100]`.
	 * @param chromaMultiplier - Factor applied to the palette chroma.
	 * @returns The memoized HCT color.
	 */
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

	/**
	 * Finds the tone with the highest representable chroma in a palette.
	 *
	 * @param palette - Palette to sample.
	 * @param startTone - Tone where the search begins.
	 * @param decreaseTone - Whether to search toward darker tones.
	 * @returns The tone with the largest chroma found.
	 */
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

	/**
	 * Chooses a tone that reaches a contrast ratio against a background.
	 *
	 * @param background - Tone of the background color.
	 * @param initialTone - Preferred tone, kept when it already passes.
	 * @param ratio - Required WCAG contrast ratio.
	 * @returns A lighter or darker tone that reaches the ratio when possible.
	 */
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

	/**
	 * Computes the WCAG contrast ratio between two tones.
	 *
	 * @param toneA - CIE L* tone of the first color.
	 * @param toneB - CIE L* tone of the second color.
	 * @returns Contrast ratio in `[1, 21]`.
	 */
	protected contrastRatio(toneA: number, toneB: number): number {
		const yA = this.yFromTone(this.clamp(toneA, 0, 100));
		const yB = this.yFromTone(this.clamp(toneB, 0, 100));
		return (Math.max(yA, yB) + 5) / (Math.min(yA, yB) + 5);
	}

	/**
	 * Solves the lightest tone that reaches a contrast ratio.
	 *
	 * This intentionally differs from `toneForContrast`: it applies a small tone
	 * bias and no safety margin, which preserves the reference scheme colors.
	 *
	 * @param background - Tone of the background color.
	 * @param ratio - Required WCAG contrast ratio.
	 * @returns The solved tone, falling back to `100` when unreachable.
	 */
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

	/**
	 * Solves the darkest tone that reaches a contrast ratio.
	 *
	 * This intentionally differs from `toneForContrast`: it applies a small tone
	 * bias and no safety margin, which preserves the reference scheme colors.
	 *
	 * @param background - Tone of the background color.
	 * @param ratio - Required WCAG contrast ratio.
	 * @returns The solved tone, falling back to `0` when unreachable.
	 */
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

	/**
	 * Converts a CIE L* tone to relative luminance on a 0-100 scale.
	 *
	 * @param tone - CIE L* tone.
	 * @returns Relative luminance scaled by 100.
	 */
	protected yFromTone(tone: number): number {
		return luminanceFromTone(tone) * 100;
	}

	/**
	 * Converts relative luminance on a 0-100 scale to a CIE L* tone.
	 *
	 * @param y - Relative luminance scaled by 100.
	 * @returns CIE L* tone.
	 */
	protected toneFromY(y: number): number {
		return toneFromLuminance(y / 100);
	}

	/**
	 * Clamps a number to an inclusive interval.
	 *
	 * @param value - Value to clamp.
	 * @param minimum - Lower bound.
	 * @param maximum - Upper bound.
	 * @returns The clamped value.
	 */
	protected clamp(value: number, minimum: number, maximum: number): number {
		return clamp(value, minimum, maximum);
	}

	/**
	 * Keeps a role tone on the correct side of the light/dark background split.
	 *
	 * @param tone - Candidate tone.
	 * @returns The adjusted tone.
	 */
	protected adjustBackgroundTone(tone: number): number {
		return tone >= 57 ? this.clamp(tone, 65, 100) : this.clamp(tone, 0, 49);
	}

	/**
	 * Applies a mode-dependent tone delta relative to a container tone.
	 *
	 * @param tone - Candidate tone.
	 * @param referenceTone - Tone of the paired container color.
	 * @returns The adjusted tone.
	 */
	protected toneDeltaPair(tone: number, referenceTone: number): number {
		const absoluteDelta = this.isDark ? -5 : 5;
		const relativeDelta = -absoluteDelta;
		return relativeDelta > 0
			? this.clamp(tone, referenceTone + relativeDelta, 100)
			: this.clamp(tone, 0, referenceTone + relativeDelta);
	}

	/**
	 * Resolves a role tone that reaches a contrast target against the highest surface.
	 *
	 * @param paletteName - Palette used to render the color.
	 * @param baseTone - Preferred tone for the role.
	 * @param ratio - Required WCAG contrast ratio.
	 * @param chromaMultiplier - Factor applied to the palette chroma.
	 * @returns The resolved HCT color.
	 */
	protected highestSurfaceContrastTone(
		paletteName: string,
		baseTone: number,
		ratio: number,
		chromaMultiplier = this.surfaceContrastChromaMultiplier,
	): Hct {
		const tone = this.contrastTone(this.highestSurfaceTone, baseTone, ratio);
		return this.variantTone(paletteName, tone, chromaMultiplier);
	}

	/**
	 * Resolves a role color at a tone that reaches a contrast target.
	 *
	 * @param paletteName - Palette used to render the color.
	 * @param baseTone - Preferred tone for the role.
	 * @param background - Tone of the background color.
	 * @param ratio - Required WCAG contrast ratio.
	 * @param chromaMultiplier - Factor applied to the palette chroma.
	 * @returns The resolved HCT color.
	 */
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

	/**
	 * Resolves a foreground color that contrasts with its own container tone.
	 *
	 * @param paletteName - Palette used to render the color.
	 * @param backgroundRoleTone - Tone of the container role.
	 * @param ratio - Required WCAG contrast ratio.
	 * @param chromaMultiplier - Factor applied to the palette chroma.
	 * @returns The resolved HCT color.
	 */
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

	/**
	 * Finds the lightest tone with high chroma inside a bounded interval.
	 *
	 * @param name - Name of the palette to sample.
	 * @param lowerBound - Inclusive lower bound of the result.
	 * @param upperBound - Inclusive upper bound of the result.
	 * @param chromaMultiplier - Factor applied to the palette chroma.
	 * @returns The selected tone.
	 */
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

	/**
	 * Finds the darkest tone with high chroma inside a bounded interval.
	 *
	 * @param name - Name of the palette to sample.
	 * @param lowerBound - Inclusive lower bound of the result.
	 * @param upperBound - Inclusive upper bound of the result.
	 * @returns The selected tone.
	 */
	protected tMinC(name: string, lowerBound = 0, upperBound = 100): number {
		return this.clamp(
			this.findBestToneForChroma(this.palette(name), 0, false),
			lowerBound,
			upperBound,
		);
	}

	/**
	 * Tone used for the primary container role.
	 */
	protected primaryContainerTone(): number {
		if (!this.isDark && this.seed.chroma <= 12) return 90;
		return this.seed.tone > 55
			? this.clamp(this.seed.tone, 61, 90)
			: this.clamp(this.seed.tone, 30, 49);
	}

	/**
	 * Tone used for the secondary container role.
	 */
	protected secondaryContainerTone(): number {
		return this.isDark
			? this.tMinC("secondary", 20, 49)
			: this.tMaxC("secondary", 61, 90);
	}

	/**
	 * Tone used for the tertiary container role.
	 */
	protected tertiaryContainerTone(): number {
		const sourceTone = this.tertiarySource.tone;
		return sourceTone > 55
			? this.clamp(sourceTone, 61, 90)
			: this.clamp(sourceTone, 20, 49);
	}

	/**
	 * Tone used for the error container role.
	 */
	protected errorContainerTone(): number {
		return this.isDark ? this.tMinC("error") : this.tMaxC("error");
	}

	/**
	 * Tone used for the primary role.
	 */
	protected primaryTone(): number {
		const initialTone =
			this.seed.chroma <= 12 ? (this.isDark ? 80 : 40) : this.seed.tone;
		return this.adjustBackgroundTone(
			this.contrastTone(
				this.highestSurfaceTone,
				this.toneDeltaPair(initialTone, this.primaryContainerTone()),
				4.5,
			),
		);
	}

	/**
	 * Tone used for the secondary role.
	 */
	protected secondaryTone(): number {
		const initialTone = this.isDark
			? this.tMinC("secondary")
			: this.tMaxC("secondary");
		return this.adjustBackgroundTone(
			this.contrastTone(
				this.highestSurfaceTone,
				this.toneDeltaPair(initialTone, this.secondaryContainerTone()),
				4.5,
			),
		);
	}

	/**
	 * Tone used for the tertiary role.
	 */
	protected tertiaryTone(): number {
		const sourceTone = this.tertiarySource.tone;
		return this.adjustBackgroundTone(
			this.contrastTone(
				this.highestSurfaceTone,
				this.toneDeltaPair(sourceTone, this.tertiaryContainerTone()),
				4.5,
			),
		);
	}

	/**
	 * Tone used for the error role.
	 */
	protected errorTone(): number {
		return this.adjustBackgroundTone(
			this.contrastTone(
				this.highestSurfaceTone,
				this.toneDeltaPair(this.tMaxC("error"), this.errorContainerTone()),
				4.5,
			),
		);
	}

	/**
	 * Tone used for the inverse surface role.
	 */
	protected inverseSurfaceTone(): number {
		return this.isDark ? 98 : 4;
	}

	/**
	 * Named palettes used by this scheme, including lazy variant overrides.
	 */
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

	/**
	 * Primary role color for this scheme.
	 */
	get primary(): Hct {
		return this.tone("primary", 40, 80);
	}

	/**
	 * Color used for content placed on the primary color.
	 */
	get onPrimary(): Hct {
		return this.tone("primary", 100, 20);
	}

	/**
	 * Container color for the primary role.
	 */
	get primaryContainer(): Hct {
		return this.tone("primary", 90, 30);
	}

	/**
	 * Color used for content placed on the primary container.
	 */
	get onPrimaryContainer(): Hct {
		return this.tone("primary", 10, 90);
	}

	/**
	 * Primary color adapted for the inverse surface.
	 */
	get inversePrimary(): Hct {
		return this.tone("primary", 80, 40);
	}

	/**
	 * Secondary role color for this scheme.
	 */
	get secondary(): Hct {
		return this.tone("secondary", 40, 80);
	}

	/**
	 * Color used for content placed on the secondary color.
	 */
	get onSecondary(): Hct {
		return this.tone("secondary", 100, 20);
	}

	/**
	 * Container color for the secondary role.
	 */
	get secondaryContainer(): Hct {
		return this.tone("secondary", 90, 30);
	}

	/**
	 * Color used for content placed on the secondary container.
	 */
	get onSecondaryContainer(): Hct {
		return this.tone("secondary", 10, 90);
	}

	/**
	 * Tertiary role color for this scheme.
	 */
	get tertiary(): Hct {
		return this.tone("tertiary", 40, 80);
	}

	/**
	 * Color used for content placed on the tertiary color.
	 */
	get onTertiary(): Hct {
		return this.tone("tertiary", 100, 20);
	}

	/**
	 * Container color for the tertiary role.
	 */
	get tertiaryContainer(): Hct {
		return this.tone("tertiary", 90, 30);
	}

	/**
	 * Color used for content placed on the tertiary container.
	 */
	get onTertiaryContainer(): Hct {
		return this.tone("tertiary", 10, 90);
	}

	/**
	 * Error role color for this scheme.
	 */
	get error(): Hct {
		return this.tone("error", 40, 80);
	}

	/**
	 * Color used for content placed on the error color.
	 */
	get onError(): Hct {
		return this.tone("error", 100, 20);
	}

	/**
	 * Container color for the error role.
	 */
	get errorContainer(): Hct {
		return this.tone("error", 90, 30);
	}

	/**
	 * Color used for content placed on the error container.
	 */
	get onErrorContainer(): Hct {
		return this.tone("error", 10, 90);
	}

	/**
	 * Background color of the scheme; matches the surface color.
	 */
	get background(): Hct {
		return this.tone("neutral", 99, 10);
	}

	/**
	 * Color used for content placed on the background.
	 */
	get onBackground(): Hct {
		return this.tone("neutral", 10, 90);
	}

	/**
	 * Surface color of the scheme.
	 */
	get surface(): Hct {
		return this.tone("neutral", 98, 6);
	}

	/**
	 * Color used for content placed on surfaces.
	 */
	get onSurface(): Hct {
		return this.tone("neutral", 10, 90);
	}

	/**
	 * Variant surface color used for differentiated surfaces.
	 */
	get surfaceVariant(): Hct {
		return this.tone("neutralVariant", 90, 30);
	}

	/**
	 * Color used for content placed on variant surfaces.
	 */
	get onSurfaceVariant(): Hct {
		return this.tone("neutralVariant", 30, 80);
	}

	/**
	 * Outline color used for dividers and borders.
	 */
	get outline(): Hct {
		return this.tone("neutralVariant", 50, 60);
	}

	/**
	 * Lower-emphasis outline color.
	 */
	get outlineVariant(): Hct {
		return this.tone("neutralVariant", 80, 30);
	}

	/**
	 * Color used for shadows.
	 */
	get shadow(): Hct {
		return this.tone("neutral", 0, 0);
	}

	/**
	 * Color used for scrims.
	 */
	get scrim(): Hct {
		return this.tone("neutral", 0, 0);
	}

	/**
	 * Surface color used on inverted surfaces.
	 */
	get inverseSurface(): Hct {
		return this.tone("neutral", 20, 90);
	}

	/**
	 * Content color used on inverted surfaces.
	 */
	get inverseOnSurface(): Hct {
		return this.tone("neutral", 95, 20);
	}

	/**
	 * Tint color applied to elevated surfaces.
	 */
	get surfaceTint(): Hct {
		return this.tone("primary", 40, 80);
	}

	/**
	 * Dim surface color for the darkest surface tier.
	 */
	get surfaceDim(): Hct {
		return this.tone("neutral", 87, 6);
	}

	/**
	 * Bright surface color for the lightest surface tier.
	 */
	get surfaceBright(): Hct {
		return this.tone("neutral", 98, 24);
	}

	/**
	 * Lowest-elevation surface container color.
	 */
	get surfaceContainerLowest(): Hct {
		return this.tone("neutral", 100, 4);
	}

	/**
	 * Low-elevation surface container color.
	 */
	get surfaceContainerLow(): Hct {
		return this.tone("neutral", 96, 10);
	}

	/**
	 * Default surface container color.
	 */
	get surfaceContainer(): Hct {
		return this.tone("neutral", 94, 12);
	}

	/**
	 * High-elevation surface container color.
	 */
	get surfaceContainerHigh(): Hct {
		return this.tone("neutral", 92, 17);
	}

	/**
	 * Highest-elevation surface container color.
	 */
	get surfaceContainerHighest(): Hct {
		return this.tone("neutral", 90, 22);
	}

	/**
	 * Returns the primary palette hue and chroma, or `undefined` to keep the base palette.
	 */
	protected getPrimaryPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	/**
	 * Returns the secondary palette hue and chroma, or `undefined` to keep the base palette.
	 */
	protected getSecondaryPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	/**
	 * Returns the tertiary palette hue and chroma, or `undefined` to keep the base palette.
	 */
	protected getTertiaryPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	/**
	 * Returns the neutral palette hue and chroma, or `undefined` to keep the base palette.
	 */
	protected getNeutralPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	/**
	 * Returns the neutral-variant palette hue and chroma, or `undefined` to keep the base palette.
	 */
	protected getNeutralVariantPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	/**
	 * Returns the error palette hue and chroma, or `undefined` to keep the base palette.
	 */
	protected getErrorPaletteDefinition():
		| readonly [hue: number, chroma: number]
		| undefined {
		return undefined;
	}

	/**
	 * Returns a palette color using the mode-specific role tone.
	 *
	 * @param palette - Name of the palette to sample.
	 * @param lightTone - Tone used in the light appearance.
	 * @param darkTone - Tone used in the dark appearance.
	 * @returns The resolved HCT color.
	 * @throws {RangeError} When the palette name is unknown.
	 */
	protected tone(palette: string, lightTone: number, darkTone: number): Hct {
		const tonalPalette = this.palettes[palette];
		if (tonalPalette === undefined) {
			throw new RangeError(`Unknown theme palette "${palette}".`);
		}

		return tonalPalette.getTone(this.mode === "light" ? lightTone : darkTone);
	}
}
