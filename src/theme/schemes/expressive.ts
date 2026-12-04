/**
 * Expressive scheme variant.
 *
 * @module theme/schemes/expressive
 */
import { Hct } from "../../hct";
import { rotateHue, errorPaletteHue } from "../hue-utils";
import { Scheme } from "../scheme";

/**
 * Scheme variant with large piecewise hue rotations and high chroma,
 * producing vivid and playful palettes.
 */
export class SchemeExpressive extends Scheme {
	/**
	 * Returns the primary palette hue and chroma.
	 */
	protected override getPrimaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.mode === "dark" ? 36 : 48];
	}

	/**
	 * Returns the secondary palette hue and chroma.
	 */
	protected override getSecondaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [
			rotateHue(
				this.seed.hue,
				[0, 105, 140, 204, 253, 278, 300, 333, 360],
				[-160, 155, -100, 96, -96, -156, -165, -160],
			),
			24,
		];
	}

	/**
	 * Returns the tertiary palette hue and chroma.
	 */
	protected override getTertiaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [
			rotateHue(
				this.seed.hue,
				[0, 105, 140, 204, 253, 278, 300, 333, 360],
				[-165, 160, -105, 101, -101, -160, -170, -165],
			),
			48,
		];
	}

	/**
	 * Returns the neutral palette hue and chroma.
	 */
	protected override getNeutralPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		const neutralHue = rotateHue(
			this.seed.hue,
			[0, 71, 124, 253, 278, 300, 360],
			[10, 0, 10, 0, 10, 0],
		);
		return [
			neutralHue,
			this.mode === "dark" ? (this.isYellow(neutralHue) ? 6 : 14) : 18,
		];
	}

	/**
	 * Returns the neutral-variant palette hue and chroma.
	 */
	protected override getNeutralVariantPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		const neutralHue = rotateHue(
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

	/**
	 * Returns the error palette hue and chroma.
	 */
	protected override getErrorPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [errorPaletteHue(this.seed.hue), 64];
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
	 * Surface color of the scheme.
	 */
	override get surface(): Hct {
		return this.variantTone("neutral", this.isDark ? 6 : 98);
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
	 * Variant surface color used for differentiated surfaces.
	 */
	override get surfaceVariant(): Hct {
		return this.surfaceContainerHighest;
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
	 * Surface color used on inverted surfaces.
	 */
	override get inverseSurface(): Hct {
		return this.variantTone("neutral", this.inverseSurfaceTone());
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
	 * Dim surface color for the darkest surface tier.
	 */
	override get surfaceDim(): Hct {
		return this.variantTone("neutral", this.isDark ? 4 : 87, 0);
	}

	/**
	 * Bright surface color for the lightest surface tier.
	 */
	override get surfaceBright(): Hct {
		return this.variantTone("neutral", this.isDark ? 24 : 98, 0);
	}

	/**
	 * Lowest-elevation surface container color.
	 */
	override get surfaceContainerLowest(): Hct {
		return this.variantTone("neutral", this.isDark ? 0 : 100);
	}

	/**
	 * Low-elevation surface container color.
	 */
	override get surfaceContainerLow(): Hct {
		return this.variantTone("neutral", this.isDark ? 10 : 96, 0);
	}

	/**
	 * Default surface container color.
	 */
	override get surfaceContainer(): Hct {
		return this.variantTone("neutral", this.isDark ? 12 : 94, 0);
	}

	/**
	 * High-elevation surface container color.
	 */
	override get surfaceContainerHigh(): Hct {
		return this.variantTone("neutral", this.isDark ? 17 : 92, 0);
	}

	/**
	 * Highest-elevation surface container color.
	 */
	override get surfaceContainerHighest(): Hct {
		return this.variantTone("neutral", this.isDark ? 22 : 90, 0);
	}

	/**
	 * Checks whether a hue falls in the yellow range.
	 *
	 * @param hue - Hue angle in degrees.
	 * @returns `true` when the hue is yellow-ish.
	 */
	private isYellow(hue: number): boolean {
		return hue >= 105 && hue < 125;
	}
}
