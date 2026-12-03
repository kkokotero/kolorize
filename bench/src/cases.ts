import {
	colorJsContrastRatio,
	kolorizeArgbFromHct,
	kolorizeContrastRatio,
	kolorizeHctFromHex,
	materialArgbFromHct,
	materialContrastRatio,
	materialHctFromHex,
} from "./operations";

export interface BenchmarkCase {
	name: string;
	run: () => unknown;
}

export interface BenchmarkComparison {
	name: string;
	cases: BenchmarkCase[];
}

type ColorPair = readonly [foreground: string, background: string];
type HctCoordinates = readonly [hue: number, chroma: number, tone: number];
type NonEmptyArray<T> = readonly [T, ...T[]];

const colors = [
	["#0be07d", "#ffffff"],
	["#6750a4", "#1d1b20"],
	["#ff5722", "#121212"],
	["#006874", "#e0f7fa"],
	["#b3261e", "#ffffff"],
	["#49454f", "#f4eff4"],
	["#8c4a60", "#210e16"],
	["#386a20", "#f6ffd9"],
] as const satisfies NonEmptyArray<ColorPair>;

const hctCases = [
	[155.5, 72.7, 79],
	[266.9, 47.8, 39],
	[37.2, 89.4, 55],
	[203.1, 62.3, 43],
	[25.4, 76.1, 40],
	[294.7, 12.5, 32],
	[350.2, 38.6, 48],
	[134.8, 54.2, 72],
] as const satisfies NonEmptyArray<HctCoordinates>;

function cycle<T>(items: NonEmptyArray<T>): () => T {
	let index = 0;
	return () => {
		const item = items[index]!;
		index = (index + 1) % items.length;
		return item;
	};
}

export function createBenchmarkComparisons(): BenchmarkComparison[] {
	const nextHex = cycle<ColorPair>(colors);
	const nextHct = cycle<HctCoordinates>(hctCases);
	const nextPair = cycle<ColorPair>(colors);

	return [
		{
			name: "HEX to HCT conversion",
			cases: [
				{ name: "Kolorize", run: () => kolorizeHctFromHex(nextHex()[0]) },
				{
					name: "Material Color Utilities",
					run: () => materialHctFromHex(nextHex()[0]),
				},
			],
		},
		{
			name: "HCT to ARGB conversion",
			cases: [
				{ name: "Kolorize", run: () => kolorizeArgbFromHct(...nextHct()) },
				{
					name: "Material Color Utilities",
					run: () => materialArgbFromHct(...nextHct()),
				},
			],
		},
		{
			name: "WCAG 2.1 contrast ratio",
			cases: [
				{ name: "Kolorize", run: () => kolorizeContrastRatio(...nextPair()) },
				{
					name: "Material Color Utilities",
					run: () => materialContrastRatio(...nextPair()),
				},
				{
					name: "Color.js",
					run: () => colorJsContrastRatio(...nextPair()),
				},
			],
		},
	];
}
