/**
 * Types for WCAG contrast calculation and validation.
 *
 * @module contrast/types
 */

import type { ColorInput } from "../internal/types";

/**
 * WCAG contrast thresholds used by {@link getContrastReport}.
 *
 * The defaults match WCAG 2.1:
 *
 * - `aa`: 4.5 for normal text.
 * - `aaa`: 7 for normal text.
 * - `large`: 3 for large text.
 * - `ui`: 3 for user-interface components and graphical objects.
 */
export interface ContrastThresholds {
	/** Minimum ratio for AA normal text. Defaults to 4.5. */
	aa: number;
	/** Minimum ratio for AAA normal text. Defaults to 7. */
	aaa: number;
	/** Minimum ratio for AA large text. Defaults to 3. */
	large: number;
	/** Minimum ratio for UI components and graphics. Defaults to 3. */
	ui: number;
}

/** Options shared by contrast calculations. */
export interface ContrastOptions {
	/**
	 * Opaque backdrop used to flatten translucent colors. Defaults to white.
	 *
	 * Foreground alpha is composited over the background, and background alpha
	 * is composited over this backdrop before relative luminance is measured.
	 */
	backdrop?: ColorInput;

	/** Partial overrides for the default WCAG thresholds. */
	thresholds?: Partial<ContrastThresholds>;
}

/** Result of checking one WCAG threshold. */
export interface ContrastCheck {
	/** Required contrast ratio. */
	required: number;
	/** Measured contrast ratio. */
	ratio: number;
	/** Whether the measured ratio reaches the requirement. */
	passes: boolean;
}

/** Full WCAG report for a foreground/background pair. */
export interface ContrastReport {
	/** Foreground color as a hex string, including alpha when translucent. */
	foreground: string;
	/** Background color as a hex string, including alpha when translucent. */
	background: string;
	/** Measured WCAG contrast ratio. */
	ratio: number;
	/** Normal text check at the AA threshold. */
	normalText: ContrastCheck;
	/** Large text check at the AA threshold. */
	largeText: ContrastCheck;
	/** UI-component and graphical-object check. */
	ui: ContrastCheck;
	/** Whether the pair reaches AA for normal text. */
	passesAA: boolean;
	/** Whether the pair reaches AAA for normal text. */
	passesAAA: boolean;
	/** Whether the pair reaches AA for large text. */
	passesAALarge: boolean;
	/** Whether the pair reaches the UI threshold. */
	passesUI: boolean;
	/** Highest normal-text level reached. */
	level: "fail" | "AA" | "AAA";
}
