import { Hct } from "../../hct";
import { Scheme } from "../scheme";

export class SchemeCmf extends Scheme {
	protected override get highestSurfaceTone(): number {
		return this.isDark ? 18 : 87;
	}

	protected override get surfaceContrastChromaMultiplier(): number {
		return 1.7;
	}

	protected override getPrimaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma];
	}

	protected override getSecondaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma * 0.5];
	}

	protected override getTertiaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		const source = this.sourceColors[1] ?? this.seed;
		return this.seed.toArgb() === source.toArgb()
			? [this.seed.hue, this.seed.chroma * 0.75]
			: [source.hue, source.chroma];
	}

	protected override getNeutralPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma * 0.2];
	}

	protected override getNeutralVariantPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma * 0.2];
	}

	protected override getErrorPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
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
		return this.variantTone("neutral", this.mode === "dark" ? 98 : 4, 1.7);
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
		return this.onRole("neutral", this.inverseSurfaceTone(), 7, 1);
	}

	override get surfaceTint(): Hct {
		return this.primary;
	}

	override get surfaceContainerLowest(): Hct {
		return this.variantTone("neutral", this.isDark ? 0 : 100);
	}

	private cmfErrorHue(primaryHue: number, tertiaryHue: number): number {
		if (primaryHue <= 8)
			return tertiaryHue <= 24 ? 28 : tertiaryHue <= 32 ? 16 : 20;
		if (primaryHue <= 16)
			return tertiaryHue <= 24 ? 32 : tertiaryHue <= 32 ? 20 : 24;
		if (primaryHue <= 20)
			return tertiaryHue <= 28 ? 32 : tertiaryHue <= 32 ? 24 : 28;
		if (primaryHue <= 28) return tertiaryHue <= 24 ? 32 : 16;
		if (primaryHue <= 32)
			return tertiaryHue <= 20 ? 24 : tertiaryHue <= 28 ? 16 : 20;
		if (primaryHue <= 40)
			return tertiaryHue > 20 && tertiaryHue <= 28 ? 16 : 24;
		if (primaryHue <= 152)
			return tertiaryHue > 24 && tertiaryHue <= 36 ? 20 : 32;
		if (primaryHue <= 272)
			return tertiaryHue > 20 && tertiaryHue <= 28 ? 16 : 24;
		return tertiaryHue > 12 && tertiaryHue <= 28 ? 32 : 16;
	}
}
