/**
 * Types for perceptual color correction.
 *
 * @module correction/types
 */

import type { ContrastReport } from "../contrast/types";
import type { Hct } from "../hct";
import type {
	ChromaRange,
	ColorInput,
	ContrastPreference,
	ToneRange,
} from "../internal/types";

/** Options for {@link adjustToneForContrast}. */
export interface AdjustToneForContrastOptions {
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
	/** Background against which the corrected color must be evaluated. */
	background?: ColorInput;
	/** Minimum WCAG contrast ratio against {@link CorrectionOptions.background}. */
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
	/** Contrast report when a background was supplied. */
	contrast?: ContrastReport;
}
