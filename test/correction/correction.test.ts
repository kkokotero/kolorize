import { getContrastReport } from "@kolorize/contrast";
import { adjustToneForContrast, correctColor } from "@kolorize/correction";
import { Hct } from "@kolorize/hct";
import { describe, expect, it } from "vitest";

describe("adjustToneForContrast", () => {
	it("returns the source when it already meets the target", () => {
		const adjusted = adjustToneForContrast("#ffffff", "#000000", 4.5);

		expect(adjusted.hex.hex).toBe("#ffffff");
	});

	it("darkens a color that fails against white", () => {
		const original = Hct.hex("#777777");
		const adjusted = adjustToneForContrast(original, "#ffffff", 4.5);

		expect(adjusted.tone).toBeLessThan(original.tone);
		expect(getContrastReport(adjusted, "#ffffff").ratio).toBeGreaterThanOrEqual(
			4.5,
		);
	});

	it("lightens when the lighter direction is preferred", () => {
		const original = Hct.hex("#777777");
		const adjusted = adjustToneForContrast(original, "#000000", 7, {
			prefer: "lighter",
		});

		expect(adjusted.tone).toBeGreaterThan(original.tone);
		expect(getContrastReport(adjusted, "#000000").ratio).toBeGreaterThanOrEqual(
			7,
		);
	});

	it("returns the highest-contrast fallback when the target is unreachable", () => {
		const adjusted = adjustToneForContrast("#777777", "#ffffff", 22);
		const report = getContrastReport(adjusted, "#ffffff");

		expect(report.ratio).toBeGreaterThan(1);
		expect(report.ratio).toBeLessThan(22);
	});
});

describe("correctColor", () => {
	it("caps aggressive chroma while preserving hue", () => {
		const original = Hct.hex("#00ff00");
		const result = correctColor(original);

		expect(result.changed).toBe(true);
		expect(result.corrected.chroma).toBeLessThanOrEqual(80);
		expect(result.corrected.tone).toBeGreaterThanOrEqual(8);
		expect(result.corrected.tone).toBeLessThanOrEqual(92);
		expect(result.corrected.hue).toBeCloseTo(original.hue, 10);
	});

	it("softens pure black by moving it into the tone range", () => {
		const result = correctColor("#000000");

		expect(result.corrected.tone).toBe(8);
		expect(result.corrected.chroma).toBe(0);
		expect(result.changed).toBe(true);
	});

	it("preserves grayscale when a minimum chroma is configured", () => {
		const original = Hct.hex("#808080");
		const result = correctColor(original, {
			chromaRange: [20, 80],
			preserveGrayscale: true,
		});

		expect(result.corrected.chroma).toBeCloseTo(original.chroma, 10);
	});

	it("leaves a comfortably balanced color unchanged", () => {
		const original = Hct.from(200, 40, 50);
		const result = correctColor(original);

		expect(result.changed).toBe(false);
		expect(result.corrected.hex.hex).toBe(original.hex.hex);
	});

	it("enforces a contrast target for the upper layer", () => {
		const original = Hct.hex("#777777");
		const result = correctColor(original, {
			against: "#ffffff",
			minContrast: 7,
		});

		expect(result.corrected.tone).toBeLessThan(original.tone);
		expect(result.contrast?.passesAAA).toBe(true);
		expect(result.contrast?.ratio).toBeGreaterThanOrEqual(7);
	});

	it("can correct the under layer against a fixed upper color", () => {
		const original = Hct.hex("#777777");
		const result = correctColor(original, {
			against: "#000000",
			role: "under",
			minContrast: 7,
		});

		expect(result.corrected.tone).toBeGreaterThan(original.tone);
		expect(result.contrast?.upper).toBe("#000000");
		expect(result.contrast?.under).toBe(result.corrected.hex.hex);
		expect(result.contrast?.ratio).toBeGreaterThanOrEqual(7);
	});

	it("can disable aesthetic clamping explicitly", () => {
		const original = Hct.hex("#000000");
		const result = correctColor(original, {
			toneRange: [0, 100],
			chromaRange: [0, 200],
		});

		expect(result.corrected.hex.hex).toBe("#000000");
		expect(result.changed).toBe(false);
	});
});
