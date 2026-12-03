/**
 * Content scheme variant.
 *
 * @module theme/schemes/content
 */
import { Hct } from "../../hct";
import { Scheme } from "../scheme";

/**
 * Scheme variant that keeps the seed hue and chroma for primary colors and
 * chooses its tertiary hue by sampling nearby analogous colors.
 */
export class SchemeContent extends Scheme {
	/**
	 * Memoized HCT samples indexed by hue angle.
	 */
	private hueColors: Hct[] | undefined;
	/**
	 * Memoized temperature scores for the sampled colors.
	 */
	private temperatureMap: Map<Hct, number> | undefined;
	/**
	 * Sampled colors sorted from coolest to warmest.
	 */
	private sortedColors: Hct[] | undefined;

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
		return [
			this.seed.hue,
			Math.max(this.seed.chroma - 32, this.seed.chroma * 0.5),
		];
	}

	/**
	 * Returns the tertiary palette hue and chroma.
	 */
	protected override getTertiaryPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		const tertiary = this.fixIfDisliked(this.analogous(3, 6)[2] ?? this.seed);
		return [tertiary.hue, tertiary.chroma];
	}

	/**
	 * Returns the neutral palette hue and chroma.
	 */
	protected override getNeutralPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma / 8];
	}

	/**
	 * Returns the neutral-variant palette hue and chroma.
	 */
	protected override getNeutralVariantPaletteDefinition(): readonly [
		hue: number,
		chroma: number,
	] {
		return [this.seed.hue, this.seed.chroma / 8 + 4];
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
	 * Nudges a hue out of ranges that are unpleasant for role colors.
	 *
	 * @param color - Candidate color.
	 * @returns The original or adjusted color.
	 */
	private fixIfDisliked(color: Hct): Hct {
		return Math.round(color.hue) >= 90 &&
			Math.round(color.hue) <= 111 &&
			Math.round(color.chroma) > 16 &&
			Math.round(color.tone) < 65
			? Hct.from(color.hue, color.chroma, 70)
			: color;
	}

	/**
	 * Wraps a hue angle into `[0, 360)`.
	 *
	 * @param hue - Hue angle in degrees.
	 * @returns The normalized hue.
	 */
	private normalizeHue(hue: number): number {
		return hue >= 0 && hue < 360 ? hue : ((hue % 360) + 360) % 360;
	}

	/** Cached HCT samples indexed by hue angle. */
	private get hctsByHue(): Hct[] {
		if (this.hueColors !== undefined) return this.hueColors;
		this.hueColors = Array.from({ length: 361 }, (_, hue) => {
			const color = Hct.from(hue, this.seed.chroma, this.seed.tone);
			return Hct.hex(color.hex.hex);
		});
		return this.hueColors;
	}

	/**
	 * Temperature scores for the sampled hues.
	 */
	private get temperatures(): Map<Hct, number> {
		if (this.temperatureMap !== undefined) return this.temperatureMap;
		this.temperatureMap = new Map(
			[...this.hctsByHue, this.seed].map((color) => [
				color,
				this.rawTemperature(color),
			]),
		);
		return this.temperatureMap;
	}

	/**
	 * Returns the warmth score of a color.
	 *
	 * @param color - Color to evaluate.
	 * @returns Warmth in `[0, 1]`.
	 */
	private temperature(color: Hct): number {
		return this.temperatures.get(color) ?? this.rawTemperature(color);
	}

	/**
	 * Sampled colors sorted from coolest to warmest.
	 */
	private get sortedByTemperature(): Hct[] {
		if (this.sortedColors !== undefined) return this.sortedColors;
		this.sortedColors = [...this.hctsByHue, this.seed].toSorted(
			(a, b) => this.temperature(a) - this.temperature(b),
		);
		return this.sortedColors;
	}

	/**
	 * Generates analogous colors around the seed hue.
	 *
	 * @param count - Number of colors to generate.
	 * @param divisions - Number of temperature intervals per hue step.
	 * @returns The generated colors.
	 */
	private analogous(count: number, divisions: number): Hct[] {
		const startHue = Math.round(this.seed.hue);
		const startColor = this.colorAtHue(startHue);
		let lastTemperature = this.relativeTemperature(startColor);
		const colors = [startColor];
		let absoluteTemperatureDelta = 0;
		for (let index = 0; index < 360; index += 1) {
			const hue = this.normalizeHue(startHue + index);
			const color = this.colorAtHue(hue);
			const temperature = this.relativeTemperature(color);
			absoluteTemperatureDelta += Math.abs(temperature - lastTemperature);
			lastTemperature = temperature;
		}

		const temperatureStep = absoluteTemperatureDelta / divisions;
		let hueOffset = 1;
		let totalTemperatureDelta = 0;
		lastTemperature = this.relativeTemperature(startColor);
		while (colors.length < divisions) {
			const hue = this.normalizeHue(startHue + hueOffset);
			const color = this.colorAtHue(hue);
			const temperature = this.relativeTemperature(color);
			totalTemperatureDelta += Math.abs(temperature - lastTemperature);
			let indexSatisfied =
				totalTemperatureDelta >= colors.length * temperatureStep;
			let indexOffset = 1;
			while (indexSatisfied && colors.length < divisions) {
				colors.push(color);
				indexSatisfied =
					totalTemperatureDelta >=
					(colors.length + indexOffset) * temperatureStep;
				indexOffset += 1;
			}
			lastTemperature = temperature;
			hueOffset += 1;
			if (hueOffset > 360) {
				while (colors.length < divisions) colors.push(color);
				break;
			}
		}

		const answers = [this.seed];
		const increaseHueCount = Math.floor((count - 1) / 2);
		for (let index = 1; index <= increaseHueCount; index += 1) {
			const offset =
				(((colors.length - index) % colors.length) + colors.length) %
				colors.length;
			const color = colors[offset];
			if (color !== undefined) answers.unshift(color);
		}
		const decreaseHueCount = count - increaseHueCount - 1;
		for (let index = 1; index <= decreaseHueCount; index += 1) {
			const color = colors[index % colors.length];
			if (color !== undefined) answers.push(color);
		}
		return answers;
	}

	/**
	 * Returns a color's warmth relative to the coldest and warmest samples.
	 *
	 * @param coldest - Temperature score of the coldest sample.
	 * @param warmest - Temperature score of the warmest sample.
	 * @returns Relative warmth in `[0, 1]`.
	 */
	private relativeTemperature(
		color: Hct,
		coldest = this.temperature(this.sortedByTemperature[0] ?? color),
		warmest = this.temperature(this.sortedByTemperature.at(-1) ?? color),
	): number {
		const range = warmest - coldest;
		return range === 0 ? 0.5 : (this.temperature(color) - coldest) / range;
	}

	/**
	 * Returns the sampled color closest to a hue angle.
	 *
	 * @param hue - Hue angle in degrees.
	 * @returns The sampled HCT color.
	 */
	private colorAtHue(hue: number): Hct {
		const color = this.hctsByHue[this.normalizeHue(hue)];
		if (color === undefined) throw new RangeError("Missing HCT hue sample.");
		return color;
	}

	/**
	 * Computes the raw Lab-based temperature of a color.
	 *
	 * @param color - Color to evaluate.
	 * @returns The temperature score.
	 */
	private rawTemperature(color: Hct): number {
		const { r, g, b } = color.rgb;
		const red = this.linearize(r);
		const green = this.linearize(g);
		const blue = this.linearize(b);
		const x =
			(0.41233895 * red + 0.35762064 * green + 0.18051042 * blue) / 0.95047;
		const y = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
		const z =
			(0.01932141 * red + 0.11916382 * green + 0.95034478 * blue) / 1.08883;
		const fx = this.labF(x);
		const fy = this.labF(y);
		const fz = this.labF(z);
		const a = 500 * (fx - fy);
		const labB = 200 * (fy - fz);
		const hue = this.normalizeHue((Math.atan2(labB, a) * 180) / Math.PI);
		const chroma = Math.sqrt(a * a + labB * labB);
		return (
			-0.5 + 0.02 * chroma ** 1.07 * Math.cos(((hue - 50) * Math.PI) / 180)
		);
	}

	/**
	 * Converts an sRGB byte to linear light.
	 *
	 * @param channel - Encoded channel in `[0, 255]`.
	 * @returns The linear-light value.
	 */
	private linearize(channel: number): number {
		const normalized = channel / 255;
		return normalized <= 0.04045
			? normalized / 12.92
			: ((normalized + 0.055) / 1.055) ** 2.4;
	}

	/**
	 * Applies the CIE Lab nonlinear response function.
	 *
	 * @param value - Normalized XYZ component.
	 * @returns The transformed component.
	 */
	private labF(value: number): number {
		const e = 216 / 24389;
		const kappa = 24389 / 27;
		return value > e ? Math.cbrt(value) : (kappa * value + 16) / 116;
	}
}
