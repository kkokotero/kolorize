/**
 * Conversion from the public string options and numeric enums to the numeric
 * values consumed by the scalar core.
 *
 * The façade keeps accepting the original string literals, so existing callers
 * do not break, while the core only ever deals with small numeric constants.
 *
 * @module internal/options
 */

import { Layer, Preference, Strength } from "./enums";

/** Layer input accepted by the public API. */
export type LayerInput = Layer | "upper" | "under" | undefined;

/** Tone-search preference accepted by the public API. */
export type PreferenceInput =
	| Preference
	| "closest"
	| "lighter"
	| "darker"
	| undefined;

/** Comfort strength accepted by the public API. */
export type StrengthInput = Strength | "soft" | "medium" | "strong" | undefined;

/**
 * Resolves a layer option to its numeric value.
 *
 * @param value - Numeric enum value or legacy string. Anything else defaults to
 * `Layer.Upper`.
 * @returns `Layer.Upper` or `Layer.Under`.
 */
export function toLayer(value: LayerInput): Layer {
	if (value === Layer.Under || value === "under") return Layer.Under;
	return Layer.Upper;
}

/**
 * Resolves a tone-search preference to its numeric value.
 *
 * @param value - Numeric enum value or legacy string. Anything else defaults to
 * `Preference.Closest`.
 * @returns `Preference.Closest`, `Lighter` or `Darker`.
 */
export function toPreference(value: PreferenceInput): Preference {
	if (value === Preference.Lighter || value === "lighter") {
		return Preference.Lighter;
	}
	if (value === Preference.Darker || value === "darker") {
		return Preference.Darker;
	}
	return Preference.Closest;
}

/**
 * Resolves a comfort strength to its numeric value.
 *
 * @param value - Numeric enum value or legacy string. Anything else defaults to
 * `Strength.Soft`.
 * @returns `Strength.Soft`, `Medium` or `Strong`.
 */
export function toStrength(value: StrengthInput): Strength {
	if (value === Strength.Strong || value === "strong") return Strength.Strong;
	if (value === Strength.Medium || value === "medium") return Strength.Medium;
	return Strength.Soft;
}
