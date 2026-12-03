import { Hct } from "../../hct";
import { Scheme } from "../scheme";

export class SchemeExpressive extends Scheme {
	protected override getPrimaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.mode === "dark" ? 36 : 48];
	}

	protected override getSecondaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [
			this.rotatedHue(
				this.seed.hue,
				[0, 105, 140, 204, 253, 278, 300, 333, 360],
				[-160, 155, -100, 96, -96, -156, -165, -160],
			),
			24,
		];
	}

	protected override getTertiaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [
			this.rotatedHue(
				this.seed.hue,
				[0, 105, 140, 204, 253, 278, 300, 333, 360],
				[-165, 160, -105, 101, -101, -160, -170, -165],
			),
			48,
		];
	}

	protected override getNeutralPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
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

	protected override getNeutralVariantPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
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

	protected override getErrorPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.errorPaletteHue(this.seed.hue), 64];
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
		return this.onRole("neutral", this.inverseSurfaceTone(), 7, 1);
	}

	override get surfaceTint(): Hct {
		return this.primary;
	}

	override get surfaceDim(): Hct {
		return this.variantTone("neutral", this.isDark ? 4 : 87, 0);
	}

	override get surfaceBright(): Hct {
		return this.variantTone("neutral", this.isDark ? 24 : 98, 0);
	}

	override get surfaceContainerLowest(): Hct {
		return this.variantTone("neutral", this.isDark ? 0 : 100);
	}

	override get surfaceContainerLow(): Hct {
		return this.variantTone("neutral", this.isDark ? 10 : 96, 0);
	}

	override get surfaceContainer(): Hct {
		return this.variantTone("neutral", this.isDark ? 12 : 94, 0);
	}

	override get surfaceContainerHigh(): Hct {
		return this.variantTone("neutral", this.isDark ? 17 : 92, 0);
	}

	override get surfaceContainerHighest(): Hct {
		return this.variantTone("neutral", this.isDark ? 22 : 90, 0);
	}
	private rotatedHue(
		hue: number,
		breakpoints: readonly number[],
		rotations: readonly number[],
	): number {
		return this.normalizeHue(
			hue + this.piecewiseValue(hue, breakpoints, rotations),
		);
	}

	private normalizeHue(hue: number): number {
		return hue >= 0 && hue < 360 ? hue : ((hue % 360) + 360) % 360;
	}

	private piecewiseHue(
		hue: number,
		breakpoints: readonly number[],
		values: readonly number[],
	): number {
		return this.normalizeHue(this.piecewiseValue(hue, breakpoints, values));
	}

	private piecewiseValue(
		hue: number,
		breakpoints: readonly number[],
		values: readonly number[],
	): number {
		const size = Math.min(breakpoints.length - 1, values.length);
		for (let index = 0; index < size; index += 1) {
			const start = breakpoints[index];
			const end = breakpoints[index + 1];
			const value = values[index];
			if (
				start !== undefined &&
				end !== undefined &&
				value !== undefined &&
				hue >= start &&
				hue < end
			) {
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
