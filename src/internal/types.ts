/**
 * Internal types used across the contrast, correction, and suggestions modules.
 *
 * @module internal/types
 */

import type { Hct } from "../hct";
import type { Preference } from "./enums";

/** A color accepted by the color utility modules. */
export type ColorInput = Hct | string;

/** Inclusive tone bounds in HCT. */
export type ToneRange = readonly [minimum: number, maximum: number];

/** Inclusive chroma bounds in CAM16 units. */
export type ChromaRange = readonly [minimum: number, maximum: number];

/** Direction used when searching for a tone that satisfies a contrast target. */
export type ContrastPreference = Preference | "closest" | "lighter" | "darker";
