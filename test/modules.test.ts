import { getContrastReport } from "@kolorize/contrast";
import { correctColor } from "@kolorize/correction";
import { getContrastReport as rootGetContrastReport } from "@kolorize/index";
import { suggestContrastColor } from "@kolorize/suggestions";
import { createTheme } from "@kolorize/theme";
import { describe, expect, it } from "vitest";

describe("flat module exports", () => {
	it("exposes contrast, correction, suggestions, and themes as separate modules", () => {
		expect(getContrastReport("#000000", "#ffffff").passesAAA).toBe(true);
		expect(rootGetContrastReport("#000000", "#ffffff").ratio).toBe(21);
		expect(createTheme("#6750a4").schemes.light.primary.tone).toBe(40);

		const corrected = correctColor("#ffffff", {
			toneRange: [0, 100],
			chromaRange: [0, 200],
		});

		expect(corrected.corrected.hex.hex).toBe("#ffffff");
		expect(suggestContrastColor("#000000", { role: "upper" })?.hex).toBe(
			"#ffffff",
		);
	});
});
