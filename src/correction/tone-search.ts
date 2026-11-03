/**
 * Tone search helpers used by the corrector.
 *
 * @module correction/tone-search
 */

import { clamp } from "../internal/color";
import type { ContrastPreference } from "../internal/types";

/**
 * Normalizes a possibly reversed range into `[minimum, maximum]`.
 *
 * @param range - Two numeric bounds in any order.
 * @returns The same bounds sorted from lowest to highest.
 */
export const normalizeRange = (
	range: readonly [number, number],
): [number, number] => [
	Math.min(range[0], range[1]),
	Math.max(range[0], range[1]),
];

/**
 * Builds tone candidates in the requested search order.
 *
 * `"closest"` alternates above and below the starting tone, while
 * `"lighter"` and `"darker"` walk in a single direction. Endpoints are always
 * included so the search can reach black or white.
 *
 * @param start - Starting tone.
 * @param minimum - Lower tone bound.
 * @param maximum - Upper tone bound.
 * @param step - Tone increment.
 * @param prefer - Search direction.
 * @returns Tone candidates in evaluation order.
 */
export const buildToneCandidates = (
	start: number,
	minimum: number,
	maximum: number,
	step: number,
	prefer: ContrastPreference,
): number[] => {
	const [low, high] = normalizeRange([minimum, maximum]);
	const safeStep = Math.max(0.1, step);
	const candidates: number[] = [];
	const seen = new Set<number>();

	const add = (tone: number): void => {
		const clamped = clamp(tone, low, high);
		const key = Math.round(clamped * 1000) / 1000;

		if (!seen.has(key)) {
			seen.add(key);
			candidates.push(clamped);
		}
	};

	if (prefer === "lighter") {
		for (let tone = start + safeStep; tone <= high; tone += safeStep) {
			add(tone);
		}
		add(high);
	} else if (prefer === "darker") {
		for (let tone = start - safeStep; tone >= low; tone -= safeStep) {
			add(tone);
		}
		add(low);
	} else {
		for (let offset = safeStep; offset <= 100; offset += safeStep) {
			add(start + offset);
			add(start - offset);
		}

		// This also catches ranges whose endpoints do not land on the step grid.
		add(low);
		add(high);
	}

	return candidates;
};
