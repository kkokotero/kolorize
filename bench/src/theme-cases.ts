import {
	argbFromHex,
	themeFromSourceColor,
} from "@material/material-color-utilities";

import { createTheme, SchemeTonalSpot } from "../../dist/theme/index.js";
import type { ThemeColorScheme } from "../../dist/theme/index.js";
import type { BenchmarkCase } from "./benchmark";

const roleNames = [
	"primary",
	"onPrimary",
	"primaryContainer",
	"onPrimaryContainer",
	"inversePrimary",
	"secondary",
	"onSecondary",
	"secondaryContainer",
	"onSecondaryContainer",
	"tertiary",
	"onTertiary",
	"tertiaryContainer",
	"onTertiaryContainer",
	"error",
	"onError",
	"errorContainer",
	"onErrorContainer",
	"background",
	"onBackground",
	"surface",
	"onSurface",
	"surfaceVariant",
	"onSurfaceVariant",
	"outline",
	"outlineVariant",
	"shadow",
	"scrim",
	"inverseSurface",
	"inverseOnSurface",
] as const satisfies readonly (keyof ThemeColorScheme)[];

const seeds = [
	"#6750a4",
	"#006874",
	"#b3261e",
	"#386a20",
	"#8c4a60",
	"#00639b",
	"#745b00",
	"#49454f",
] as const;

function createSeedCycle(): () => (typeof seeds)[number] {
	let index = 0;
	return () => {
		const seed = seeds[index];
		if (seed === undefined)
			throw new RangeError("Theme seeds cannot be empty.");
		index = (index + 1) % seeds.length;
		return seed;
	};
}

function resolveKolorizeRoles(scheme: ThemeColorScheme): number[] {
	return roleNames.map((role) => scheme[role].toArgb());
}

export function createKolorizeTheme(seed: string): number[] {
	const theme = createTheme(seed, { scheme: SchemeTonalSpot });
	return [
		...resolveKolorizeRoles(theme.schemes.light),
		...resolveKolorizeRoles(theme.schemes.dark),
	];
}

export function createMaterialTheme(seed: string): number[] {
	const theme = themeFromSourceColor(argbFromHex(seed));
	return [
		...Object.values(theme.schemes.light.toJSON()),
		...Object.values(theme.schemes.dark.toJSON()),
	];
}

export function createThemeBenchmarkCases(): BenchmarkCase[] {
	const nextKolorizeSeed = createSeedCycle();
	const nextMaterialSeed = createSeedCycle();

	return [
		{
			name: "Tema completo · Kolorize",
			run: () => createKolorizeTheme(nextKolorizeSeed()),
		},
		{
			name: "Tema completo · Material Color Utilities",
			run: () => createMaterialTheme(nextMaterialSeed()),
		},
	];
}

export const commonThemeRoleCount = roleNames.length;
