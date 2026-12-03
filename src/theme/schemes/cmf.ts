/**
 * CMF scheme variant.
 *
 * @module theme/schemes/cmf
 */
import { Hct } from "../../hct";
import { Scheme } from "../scheme";

/**
 * Scheme variant that derives palette chroma directly from the seed and uses
 * an optional second source color for tertiary and error hues.
 */
export class SchemeCmf extends Scheme {
	/**
	 * Tone of the highest-elevation surface used as a contrast reference.
	 */
	protected override get highestSurfaceTone(): number {
		return this.isDark ? 18 : 87;
	}

	/**
	 * Chroma multiplier applied to neutral surfaces when measuring contrast.
	 */
	protected override get surfaceContrastChromaMultiplier(): number {
		return 1.7;
	}

	/**
	 * Returns the primary palette hue and chroma.
	 */
	protected override getPrimaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma];
	}

	/**
	 * Returns the secondary palette hue and chroma.
	 */
	protected override getSecondaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma * 0.5];
	}

	/**
	 * Returns the tertiary palette hue and chroma.
	 */
	protected override getTertiaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		const source = this.sourceColors[1] ?? this.seed;
		return this.seed.toArgb() === source.toArgb()
			? [this.seed.hue, this.seed.chroma * 0.75]
			: [source.hue, source.chroma];
	}

	/**
	 * Returns the neutral palette hue and chroma.
	 */
	protected override getNeutralPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma * 0.2];
	}

	/**
	 * Returns the neutral-variant palette hue and chroma.
	 */
	protected override getNeutralVariantPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma * 0.2];
	}

	/**
	 * Returns the error palette hue and chroma.
	 */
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

	/**
	 * Surface color of the scheme.
	 */
	override get surface(): Hct {
		return this.variantTone("neutral", this.mode === "dark" ? 4 : 98);
	}

	/**
	 * Background color of the scheme; matches the surface color.
	 */
	override get background(): Hct {
		return this.surface;
	}

	/**
	 * Color used for content placed on the background.
	 */
	override get onBackground(): Hct {
		return this.onSurface;
	}

	/**
	 * Variant surface color used for differentiated surfaces.
	 */
	override get surfaceVariant(): Hct {
		return this.surfaceContainerHighest;
	}

	/**
	 * Surface color used on inverted surfaces.
	 */
	override get inverseSurface(): Hct {
		return this.variantTone("neutral", this.mode === "dark" ? 98 : 4, 1.7);
	}

	/**
	 * Dim surface color for the darkest surface tier.
	 */
	override get surfaceDim(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 4 : 87,
			this.mode === "dark" ? 1 : 1.7,
		);
	}

	/**
	 * Bright surface color for the lightest surface tier.
	 */
	override get surfaceBright(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 18 : 98,
			this.mode === "dark" ? 1.7 : 1,
		);
	}

	/**
	 * Low-elevation surface container color.
	 */
	override get surfaceContainerLow(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 6 : 96,
			this.mode === "dark" ? 1.25 : 0,
		);
	}

	/**
	 * Default surface container color.
	 */
	override get surfaceContainer(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 9 : 94,
			this.mode === "dark" ? 1.4 : 0,
		);
	}

	/**
	 * High-elevation surface container color.
	 */
	override get surfaceContainerHigh(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 12 : 92,
			this.mode === "dark" ? 1.5 : 0,
		);
	}

	/**
	 * Highest-elevation surface container color.
	 */
	override get surfaceContainerHighest(): Hct {
		return this.variantTone(
			"neutral",
			this.mode === "dark" ? 15 : 90,
			this.mode === "dark" ? 1.7 : 0,
		);
	}

	/**
	 * Tone used for the primary container role.
	 */
	private primaryContainerTone(): number {
		if (!this.isDark && this.seed.chroma <= 12) return 90;
		return this.seed.tone > 55
			? this.clamp(this.seed.tone, 61, 90)
			: this.clamp(this.seed.tone, 30, 49);
	}

	/**
	 * Tone used for the secondary container role.
	 */
	private secondaryContainerTone(): number {
		return this.isDark
			? this.tMinC("secondary", 20, 49)
			: this.tMaxC("secondary", 61, 90);
	}

	/**
	 * Tone used for the tertiary container role.
	 */
	private tertiaryContainerTone(): number {
		const sourceTone = this.tertiarySource.tone;
		return sourceTone > 55
			? this.clamp(sourceTone, 61, 90)
			: this.clamp(sourceTone, 20, 49);
	}

	/**
	 * Tone used for the error container role.
	 */
	private errorContainerTone(): number {
		return this.isDark ? this.tMinC("error") : this.tMaxC("error");
	}

	/**
	 * Tone used for the primary role.
	 */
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

	/**
	 * Tone used for the secondary role.
	 */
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

	/**
	 * Tone used for the tertiary role.
	 */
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

	/**
	 * Tone used for the error role.
	 */
	private errorTone(): number {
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
	private inverseSurfaceTone(): number {
		return this.isDark ? 98 : 4;
	}

	/**
	 * Primary role color for this scheme.
	 */
	override get primary(): Hct {
		return this.variantTone("primary", this.primaryTone());
	}

	/**
	 * Color used for content placed on the primary color.
	 */
	override get onPrimary(): Hct {
		return this.onRole("primary", this.primaryTone(), 6);
	}

	/**
	 * Container color for the primary role.
	 */
	override get primaryContainer(): Hct {
		return this.variantTone("primary", this.primaryContainerTone());
	}

	/**
	 * Color used for content placed on the primary container.
	 */
	override get onPrimaryContainer(): Hct {
		return this.onRole("primary", this.primaryContainerTone(), 6);
	}

	/**
	 * Primary color adapted for the inverse surface.
	 */
	override get inversePrimary(): Hct {
		return this.contrastRole(
			"primary",
			this.tMaxC("primary"),
			this.inverseSurfaceTone(),
			6,
		);
	}

	/**
	 * Secondary role color for this scheme.
	 */
	override get secondary(): Hct {
		return this.variantTone("secondary", this.secondaryTone());
	}

	/**
	 * Color used for content placed on the secondary color.
	 */
	override get onSecondary(): Hct {
		return this.onRole("secondary", this.secondaryTone(), 6);
	}

	/**
	 * Container color for the secondary role.
	 */
	override get secondaryContainer(): Hct {
		return this.variantTone("secondary", this.secondaryContainerTone());
	}

	/**
	 * Color used for content placed on the secondary container.
	 */
	override get onSecondaryContainer(): Hct {
		return this.onRole("secondary", this.secondaryContainerTone(), 6);
	}

	/**
	 * Tertiary role color for this scheme.
	 */
	override get tertiary(): Hct {
		return this.variantTone("tertiary", this.tertiaryTone());
	}

	/**
	 * Color used for content placed on the tertiary color.
	 */
	override get onTertiary(): Hct {
		return this.onRole("tertiary", this.tertiaryTone(), 6);
	}

	/**
	 * Container color for the tertiary role.
	 */
	override get tertiaryContainer(): Hct {
		return this.variantTone("tertiary", this.tertiaryContainerTone());
	}

	/**
	 * Color used for content placed on the tertiary container.
	 */
	override get onTertiaryContainer(): Hct {
		return this.onRole("tertiary", this.tertiaryContainerTone(), 6);
	}

	/**
	 * Error role color for this scheme.
	 */
	override get error(): Hct {
		return this.variantTone("error", this.errorTone());
	}

	/**
	 * Color used for content placed on the error color.
	 */
	override get onError(): Hct {
		return this.onRole("error", this.errorTone(), 6);
	}

	/**
	 * Container color for the error role.
	 */
	override get errorContainer(): Hct {
		return this.variantTone("error", this.errorContainerTone());
	}

	/**
	 * Color used for content placed on the error container.
	 */
	override get onErrorContainer(): Hct {
		return this.onRole("error", this.errorContainerTone(), 6);
	}

	/**
	 * Color used for content placed on surfaces.
	 */
	override get onSurface(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			this.isDark ? 11 : 9,
		);
	}

	/**
	 * Color used for content placed on variant surfaces.
	 */
	override get onSurfaceVariant(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			this.isDark ? 6 : 4.5,
		);
	}

	/**
	 * Outline color used for dividers and borders.
	 */
	override get outline(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			3,
		);
	}

	/**
	 * Lower-emphasis outline color.
	 */
	override get outlineVariant(): Hct {
		return this.highestSurfaceContrastTone(
			"neutral",
			this.highestSurfaceTone,
			1.5,
		);
	}

	/**
	 * Color used for shadows.
	 */
	override get shadow(): Hct {
		return this.variantTone("neutral", 0);
	}

	/**
	 * Color used for scrims.
	 */
	override get scrim(): Hct {
		return this.variantTone("neutral", 0);
	}

	/**
	 * Content color used on inverted surfaces.
	 */
	override get inverseOnSurface(): Hct {
		return this.onRole("neutral", this.inverseSurfaceTone(), 7, 1);
	}

	/**
	 * Tint color applied to elevated surfaces.
	 */
	override get surfaceTint(): Hct {
		return this.primary;
	}

	/**
	 * Lowest-elevation surface container color.
	 */
	override get surfaceContainerLowest(): Hct {
		return this.variantTone("neutral", this.isDark ? 0 : 100);
	}

	/**
	 * Derives the error hue from the primary and tertiary hues.
	 *
	 * @param primaryHue - Primary palette hue in degrees.
	 * @param tertiaryHue - Tertiary palette hue in degrees.
	 * @returns The error palette hue.
	 */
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
