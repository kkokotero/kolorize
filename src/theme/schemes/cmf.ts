import { Hct } from "../../hct";
import { Scheme } from "../scheme";
import { TonalPalette } from "../tonal-palette";

export class SchemeCmf extends Scheme {
	private readonly scaledPalettes = new Map<string, TonalPalette>();
	private readonly renderedColors = new Map<string, Hct>();

	protected override getPrimaryPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [this.seed.hue, this.seed.chroma];
	}

	protected override getSecondaryPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [this.seed.hue, this.seed.chroma * 0.5];
	}

	protected override getTertiaryPaletteDefinition(): readonly [hue: number, chroma: number] {
		const source = this.sourceColors[1] ?? this.seed;
		return this.seed.toArgb() === source.toArgb()
			? [this.seed.hue, this.seed.chroma * 0.75]
			: [source.hue, source.chroma];
	}

	protected override getNeutralPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [this.seed.hue, this.seed.chroma * 0.2];
	}

	protected override getNeutralVariantPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [this.seed.hue, this.seed.chroma * 0.2];
	}

	protected override getErrorPaletteDefinition(): readonly [hue: number, chroma: number] {
		const source = this.sourceColors[1] ?? this.seed;
		return [
			this.cmfErrorHue(this.seed.hue, source.hue),
			Math.max(this.seed.chroma, 50),
		];
	}

	override get surface(): Hct {
		return this.variantTone("neutral", this.mode === "dark" ? 4 : 98);
	}

	override get background(): Hct {
		return this.surface;
	}

	override get onBackground(): Hct {
		return this.onSurface;
	}

	override get surfaceVariant(): Hct {
		return this.surfaceContainerHighest;
	}

	override get inverseSurface(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 98 : 4,
			1.7,
		);
	}

	override get surfaceDim(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 4 : 87,
			this.mode === "dark" ? 1 : 1.7,
		);
	}

	override get surfaceBright(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 18 : 98,
			this.mode === "dark" ? 1.7 : 1,
		);
	}

	override get surfaceContainerLow(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 6 : 96,
			this.mode === "dark" ? 1.25 : 0,
		);
	}

	override get surfaceContainer(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 9 : 94,
			this.mode === "dark" ? 1.4 : 0,
		);
	}

	override get surfaceContainerHigh(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 12 : 92,
			this.mode === "dark" ? 1.5 : 0,
		);
	}

	override get surfaceContainerHighest(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 15 : 90,
			this.mode === "dark" ? 1.7 : 0,
		);
	}

	private get isDark(): boolean {
		return this.mode === "dark";
	}

	private get highestSurfaceTone(): number {
		return this.isDark ? 18 : 87;
	}

	private get surfaceContrastChromaMultiplier(): number {
		return 1.7;
	}

	private get tertiarySource(): Hct {
		return this.sourceColors[1] ?? this.seed;
	}

	private palette(name: string, chromaMultiplier = 1): TonalPalette {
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

	private variantTone(
		name: string,
		tone: number,
		chromaMultiplier = 1,
	): Hct {
		const normalizedTone = this.clamp(tone, 0, 100);
		const key = `${name}:${chromaMultiplier}:${normalizedTone}`;
		const cached = this.renderedColors.get(key);
		if (cached !== undefined) return cached;
		const color = this.palette(name, chromaMultiplier).getTone(normalizedTone);
		const rendered = Hct.hex(color.hex.hex);
		this.renderedColors.set(key, rendered);
		return rendered;
	}

	private primaryContainerTone(): number {
		if (!this.isDark && this.seed.chroma <= 12) return 90;
		return this.seed.tone > 55
			? this.clamp(this.seed.tone, 61, 90)
			: this.clamp(this.seed.tone, 30, 49);
	}

	private secondaryContainerTone(): number {
		return this.isDark
			? this.tMinC("secondary", 20, 49)
			: this.tMaxC("secondary", 61, 90);
	}

	private tertiaryContainerTone(): number {
		const sourceTone = this.tertiarySource.tone;
		return sourceTone > 55
			? this.clamp(sourceTone, 61, 90)
			: this.clamp(sourceTone, 20, 49);
	}

	private errorContainerTone(): number {
		return this.isDark ? this.tMinC("error") : this.tMaxC("error");
	}

	private primaryTone(): number {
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

	private secondaryTone(): number {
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

	private tertiaryTone(): number {
		const sourceTone = this.tertiarySource.tone;
		return this.adjustBackgroundTone(
			this.contrastTone(
				this.highestSurfaceTone,
				this.toneDeltaPair(sourceTone, this.tertiaryContainerTone()),
				4.5,
			),
		);
	}

	private errorTone(): number {
		return this.adjustBackgroundTone(
			this.contrastTone(
				this.highestSurfaceTone,
				this.toneDeltaPair(this.tMaxC("error"), this.errorContainerTone()),
				4.5,
			),
		);
	}

	private inverseSurfaceTone(): number {
		return this.isDark ? 98 : 4;
	}

	private highestSurfaceContrastTone(
		paletteName: string,
		baseTone: number,
		ratio: number,
		chromaMultiplier = this.surfaceContrastChromaMultiplier,
	): Hct {
		const tone = this.contrastTone(this.highestSurfaceTone, baseTone, ratio);
		return this.variantTone(paletteName, tone, chromaMultiplier);
	}

	private contrastRole(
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

	private onRole(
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

	private toneDeltaPair(
		tone: number,
		referenceTone: number,
	): number {
		const absoluteDelta = this.isDark ? -5 : 5;
		const relativeDelta = -absoluteDelta;
		return relativeDelta > 0
			? this.clamp(tone, referenceTone + relativeDelta, 100)
			: this.clamp(tone, 0, referenceTone + relativeDelta);
	}

	private tMaxC(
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

	private tMinC(name: string, lowerBound = 0, upperBound = 100): number {
		return this.clamp(this.findBestToneForChroma(this.palette(name), 0, false), lowerBound, upperBound);
	}

	override get primary(): Hct {
		return this.variantTone("primary", this.primaryTone());
	}

	override get onPrimary(): Hct {
		return this.onRole("primary", this.primaryTone(), 6);
	}

	override get primaryContainer(): Hct {
		return this.variantTone("primary", this.primaryContainerTone());
	}

	override get onPrimaryContainer(): Hct {
		return this.onRole("primary", this.primaryContainerTone(), 6);
	}

	override get inversePrimary(): Hct {
		return this.contrastRole(
			"primary",
			this.tMaxC("primary"),
			this.inverseSurfaceTone(),
			6,
		);
	}

	override get secondary(): Hct {
		return this.variantTone("secondary", this.secondaryTone());
	}

	override get onSecondary(): Hct {
		return this.onRole("secondary", this.secondaryTone(), 6);
	}

	override get secondaryContainer(): Hct {
		return this.variantTone("secondary", this.secondaryContainerTone());
	}

	override get onSecondaryContainer(): Hct {
		return this.onRole("secondary", this.secondaryContainerTone(), 6);
	}

	override get tertiary(): Hct {
		return this.variantTone("tertiary", this.tertiaryTone());
	}

	override get onTertiary(): Hct {
		return this.onRole("tertiary", this.tertiaryTone(), 6);
	}

	override get tertiaryContainer(): Hct {
		return this.variantTone("tertiary", this.tertiaryContainerTone());
	}

	override get onTertiaryContainer(): Hct {
		return this.onRole("tertiary", this.tertiaryContainerTone(), 6);
	}

	override get error(): Hct {
		return this.variantTone("error", this.errorTone());
	}

	override get onError(): Hct {
		return this.onRole("error", this.errorTone(), 6);
	}

	override get errorContainer(): Hct {
		return this.variantTone("error", this.errorContainerTone());
	}

	override get onErrorContainer(): Hct {
		return this.onRole("error", this.errorContainerTone(), 6);
	}







	override get onSurface(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			this.isDark ? 11 : 9,
		);
	}



	override get onSurfaceVariant(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			this.isDark ? 6 : 4.5,
		);
	}

	override get outline(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			3,
		);
	}

	override get outlineVariant(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			1.5,
		);
	}

	override get shadow(): Hct {
		return this.variantTone("neutral", 0);
	}

	override get scrim(): Hct {
		return this.variantTone("neutral", 0);
	}



	override get inverseOnSurface(): Hct {
		return this.onRole(
			"neutral",
			this.inverseSurfaceTone(),
			7,
			1,
		);
	}

	override get surfaceTint(): Hct {
		return this.primary;
	}





	override get surfaceContainerLowest(): Hct {
		return this.variantTone("neutral", this.isDark ? 0 : 100);
	}








	private findBestToneForChroma(
		palette: TonalPalette,
		startTone: number,
		decreaseTone: boolean,
	): number {
		let tone = startTone;
		let answer = tone;
		let bestChroma = Hct.hex(palette.getTone(tone).hex.hex).chroma;
		while (bestChroma < palette.chroma) {
			if (tone < 0 || tone > 100) break;
			tone += decreaseTone ? -1 : 1;
			const candidate = palette.getTone(tone);
			const candidateChroma = Hct.hex(candidate.hex.hex).chroma;
			if (bestChroma < candidateChroma) {
				bestChroma = candidateChroma;
				answer = tone;
			}
		}
		return answer;
	}

	private contrastTone(
		background: number,
		initialTone: number,
		ratio: number,
	): number {
		if (this.contrastRatio(background, initialTone) >= ratio) return initialTone;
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
		return darkerRatio >= ratio || darkerRatio >= lighterRatio ? darker : lighter;
	}

	private contrastRatio(toneA: number, toneB: number): number {
		const yA = this.yFromTone(this.clamp(toneA, 0, 100));
		const yB = this.yFromTone(this.clamp(toneB, 0, 100));
		return (Math.max(yA, yB) + 5) / (Math.min(yA, yB) + 5);
	}

	private lighterTone(background: number, ratio: number): number {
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

	private darkerTone(background: number, ratio: number): number {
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

	private yFromTone(tone: number): number {
		return tone > 8
			? ((tone + 16) / 116) ** 3 * 100
			: (tone / (24389 / 27)) * 100;
	}

	private toneFromY(y: number): number {
		const normalized = y / 100;
		const e = 216 / 24389;
		const kappa = 24389 / 27;
		const f =
			normalized > e
				? Math.cbrt(normalized)
				: (kappa * normalized + 16) / 116;
		return 116 * f - 16;
	}

	private clamp(value: number, minimum: number, maximum: number): number {
		return Math.min(maximum, Math.max(minimum, value));
	}

	private adjustBackgroundTone(tone: number): number {
		return tone >= 57 ? this.clamp(tone, 65, 100) : this.clamp(tone, 0, 49);
	}

	private cmfErrorHue(primaryHue: number, tertiaryHue: number): number {
		if (primaryHue <= 8) return tertiaryHue <= 24 ? 28 : tertiaryHue <= 32 ? 16 : 20;
		if (primaryHue <= 16) return tertiaryHue <= 24 ? 32 : tertiaryHue <= 32 ? 20 : 24;
		if (primaryHue <= 20) return tertiaryHue <= 28 ? 32 : tertiaryHue <= 32 ? 24 : 28;
		if (primaryHue <= 28) return tertiaryHue <= 24 ? 32 : 16;
		if (primaryHue <= 32) return tertiaryHue <= 20 ? 24 : tertiaryHue <= 28 ? 16 : 20;
		if (primaryHue <= 40) return tertiaryHue > 20 && tertiaryHue <= 28 ? 16 : 24;
		if (primaryHue <= 152) return tertiaryHue > 24 && tertiaryHue <= 36 ? 20 : 32;
		if (primaryHue <= 272) return tertiaryHue > 20 && tertiaryHue <= 28 ? 16 : 24;
		return tertiaryHue > 12 && tertiaryHue <= 28 ? 32 : 16;
	}
}
