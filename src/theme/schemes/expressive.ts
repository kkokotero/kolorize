import { Hct } from "../../hct";
import { Scheme } from "../scheme";
import { TonalPalette } from "../tonal-palette";

export class SchemeExpressive extends Scheme {
	private readonly scaledPalettes = new Map<string, TonalPalette>();
	private readonly renderedColors = new Map<string, Hct>();

	protected override getPrimaryPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [this.seed.hue, this.mode === "dark" ? 36 : 48];
	}

	protected override getSecondaryPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [
			this.rotatedHue(
				this.seed.hue,
				[0, 105, 140, 204, 253, 278, 300, 333, 360],
				[-160, 155, -100, 96, -96, -156, -165, -160],
			),
			24,
		];
	}

	protected override getTertiaryPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [
			this.rotatedHue(
				this.seed.hue,
				[0, 105, 140, 204, 253, 278, 300, 333, 360],
				[-165, 160, -105, 101, -101, -160, -170, -165],
			),
			48,
		];
	}

	protected override getNeutralPaletteDefinition(): readonly [hue: number, chroma: number] {
		const neutralHue = this.rotatedHue(
			this.seed.hue,
			[0, 71, 124, 253, 278, 300, 360],
			[10, 0, 10, 0, 10, 0],
		);
		return [
			neutralHue,
			this.mode === "dark" ? (this.isYellow(neutralHue) ? 6 : 14) : 18,
		];
	}

	protected override getNeutralVariantPaletteDefinition(): readonly [hue: number, chroma: number] {
		const neutralHue = this.rotatedHue(
			this.seed.hue,
			[0, 71, 124, 253, 278, 300, 360],
			[10, 0, 10, 0, 10, 0],
		);
		const neutralChroma =
			this.mode === "dark" ? (this.isYellow(neutralHue) ? 6 : 14) : 18;
		return [
			neutralHue,
			neutralChroma * (this.isYellow(neutralHue) ? 1.6 : 2.3),
		];
	}

	protected override getErrorPaletteDefinition(): readonly [hue: number, chroma: number] {
		return [this.errorPaletteHue(this.seed.hue), 64];
	}

	private get isDark(): boolean {
		return this.mode === "dark";
	}

	private get highestSurfaceTone(): number {
		return this.isDark ? 24 : 87;
	}

	private get surfaceContrastChromaMultiplier(): number {
		return 0;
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

	override get background(): Hct {
		return this.surface;
	}

	override get onBackground(): Hct {
		return this.onSurface;
	}

	override get surface(): Hct {
		return this.variantTone("neutral", this.isDark ? 6 : 98);
	}

	override get onSurface(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			this.isDark ? 11 : 9,
		);
	}

	override get surfaceVariant(): Hct {
		return this.surfaceContainerHighest;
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

	override get inverseSurface(): Hct {
		return this.variantTone("neutral", this.inverseSurfaceTone());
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

	override get surfaceDim(): Hct {
		return this.variantTone(
			"neutral",
			this.isDark ? 4 : 87,
			0,
		);
	}

	override get surfaceBright(): Hct {
		return this.variantTone(
			"neutral",
			this.isDark ? 24 : 98,
			0,
		);
	}

	override get surfaceContainerLowest(): Hct {
		return this.variantTone("neutral", this.isDark ? 0 : 100);
	}

	override get surfaceContainerLow(): Hct {
		return this.variantTone(
			"neutral",
			this.isDark ? 10 : 96,
			0,
		);
	}

	override get surfaceContainer(): Hct {
		return this.variantTone(
			"neutral",
			this.isDark ? 12 : 94,
			0,
		);
	}

	override get surfaceContainerHigh(): Hct {
		return this.variantTone(
			"neutral",
			this.isDark ? 17 : 92,
			0,
		);
	}

	override get surfaceContainerHighest(): Hct {
		return this.variantTone(
			"neutral",
			this.isDark ? 22 : 90,
			0,
		);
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

	private rotatedHue(hue: number, breakpoints: readonly number[], rotations: readonly number[]): number {
		return this.normalizeHue(hue + this.piecewiseValue(hue, breakpoints, rotations));
	}

	private normalizeHue(hue: number): number {
		return hue >= 0 && hue < 360 ? hue : ((hue % 360) + 360) % 360;
	}

	private piecewiseHue(hue: number, breakpoints: readonly number[], values: readonly number[]): number {
		return this.normalizeHue(this.piecewiseValue(hue, breakpoints, values));
	}

	private piecewiseValue(hue: number, breakpoints: readonly number[], values: readonly number[]): number {
		const size = Math.min(breakpoints.length - 1, values.length);
		for (let index = 0; index < size; index += 1) {
			const start = breakpoints[index];
			const end = breakpoints[index + 1];
			const value = values[index];
			if (start !== undefined && end !== undefined && value !== undefined && hue >= start && hue < end) {
				return value;
			}
		}
		return 0;
	}
	private errorPaletteHue(hue: number): number {
		return this.piecewiseHue(
			hue,
			[0, 3, 13, 23, 33, 43, 153, 273, 360],
			[12, 22, 32, 12, 22, 32, 22, 12],
		);
	}
	private isYellow(hue: number): boolean {
		return hue >= 105 && hue < 125;
	}
}
