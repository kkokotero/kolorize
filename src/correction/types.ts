/**
 * Types for perceptual color correction.
 *
 * @module correction/types
 */

import type { ContrastReport } from "../contrast/types";
import type { Hct } from "../hct";
import type { Layer, Strength } from "../internal/enums";
import type {
	ChromaRange,
	ColorInput,
	ContrastPreference,
	ToneRange,
} from "../internal/types";

/** Layer being modified relative to the fixed color. */
export type ContrastLayer = Layer | "upper" | "under";

/** Intensity of the color comfort adjustments. */
export type CorrectionStrength = Strength | "soft" | "medium" | "strong";

/** Options for {@link adjustToneForContrast}. */
export interface AdjustToneForContrastOptions {
	/** Layer occupied by the color being adjusted. Defaults to `"upper"`. */
	role?: ContrastLayer;
	/** Preferred direction when more than one tone satisfies the target. */
	prefer?: ContrastPreference;
	/** Tone bounds used during the search. Defaults to `[0, 100]`. */
	toneRange?: ToneRange;
	/** Tone increment used during the search. Defaults to `1`. */
	step?: number;
	/** Opaque backdrop used for translucent colors. Defaults to white. */
	backdrop?: ColorInput;
}

/** Options for {@link correctColor}. */
export interface CorrectionOptions {
	/** Fixed color in the other layer for contrast correction and reporting. */
	against?: ColorInput;
	/** Layer occupied by the color being corrected. Defaults to `"upper"`. */
	role?: ContrastLayer;
	/**
	 * Color comfort adjustment intensity. Defaults to `"soft"` to preserve the
	 * existing correction behavior. Stronger levels reduce chroma and harmonize
	 * hue toward `against` when it is chromatic.
	 */
	strength?: CorrectionStrength;
	/** Minimum WCAG contrast ratio against {@link CorrectionOptions.against}. */
	minContrast?: number;
	/** Preferred direction when correcting contrast. Defaults to `"closest"`. */
	prefer?: ContrastPreference;
	/**
	 * Comfortable tone bounds applied before contrast correction. Defaults to
	 * `[8, 92]` to avoid harsh pure black and pure white.
	 */
	toneRange?: ToneRange;
	/** Comfortable chroma bounds. Defaults to `[0, 80]`. */
	chromaRange?: ChromaRange;
	/**
	 * Tone bounds used while satisfying contrast. Defaults to `[0, 100]` so the
	 * corrector can reach black or white when a high ratio requires it.
	 */
	contrastToneRange?: ToneRange;
	/** Keep near-gray colors gray even when `chromaRange` has a positive minimum. */
	preserveGrayscale?: boolean;
	/** Tone increment used during contrast correction. Defaults to `1`. */
	step?: number;
	/** Opaque backdrop used for translucent colors. Defaults to white. */
	backdrop?: ColorInput;
}

/** Options for correcting both colors in a contrast pair. */
export interface CorrectionPairOptions extends Omit<
	CorrectionOptions,
	"against" | "role"
> {
	/** Layer whose tone is adjusted to reach `minContrast`. Defaults to `"upper"`. */
	role?: ContrastLayer;
}

/** A single numeric adjustment. */
export interface CorrectionAdjustment {
	/** Value before correction. */
	from: number;
	/** Value after correction. */
	to: number;
}

/** Result returned by {@link correctColor}. */
export interface CorrectionResult {
	/** Original color. */
	original: Hct;
	/** Corrected color. */
	corrected: Hct;
	/** Whether any HCT coordinate changed. */
	changed: boolean;
	/** Tone adjustment details. */
	tone: CorrectionAdjustment;
	/** Chroma adjustment details. */
	chroma: CorrectionAdjustment;
	/** Contrast report when {@link CorrectionOptions.against} was supplied. */
	contrast?: ContrastReport;
}

/** Result of correcting both layers of a color pair. */
export interface CorrectionPairResult {
	/** Corrected upper-layer color and its adjustments. */
	upper: CorrectionResult;
	/** Corrected under-layer color and its adjustments. */
	under: CorrectionResult;
	/** Contrast report for the final corrected pair. */
	contrast: ContrastReport;
}
