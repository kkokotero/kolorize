<img src="./misc/banner.svg" alt="Kolorize" />

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="MIT license" /></a>
  <a href="https://www.npmjs.com/package/kolorize"><img src="https://img.shields.io/npm/v/kolorize.svg" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/kolorize"><img src="https://img.shields.io/npm/dm/kolorize.svg" alt="monthly downloads" /></a>
</p>

# Kolorize

Perceptual color tools for building and managing flexible color systems. Work
with individual colors in HCT, create tonal palettes from a base color, correct
color pairs, check WCAG contrast, and explore alternatives. Use the modules
independently and compose them into the design system your product needs.

## Install

```sh
npm install kolorize
```

Kolorize is an ECMAScript module and has no runtime dependencies.

## Modules

| Import                 | What it helps with                                                          |
| ---------------------- | --------------------------------------------------------------------------- |
| `kolorize/hct`         | Create and inspect colors in HCT and convert them to HEX and other formats  |
| `kolorize/contrast`    | Measure luminance, calculate WCAG contrast, and build reports               |
| `kolorize/correction`  | Correct a color or a layered color pair, with configurable comfort strength |
| `kolorize/suggestions` | Generate contrast-oriented color alternatives                               |
| `kolorize/theme`      | Generate HCT tonal palettes and light/dark semantic color schemes            |

## Architecture

The public API keeps its value objects (`Hct`, contrast reports, correction
results), but all numeric work happens in a small scalar core under
`src/internal/core`:

- `channels.ts` — ARGB packing, hex parsing/formatting, sRGB transfer functions
  and relative luminance.
- `hct.ts` — CAM16 forward/inverse transforms and the sRGB gamut solver.
- `contrast.ts` — WCAG ratios and an **O(1) tone solver**.

Core functions return one number (or a boolean) and never mutate module state.
`Hct` is a façade that resolves its packed RGB once in the factory; contrast and
correction APIs are thin wrappers around the core. Everything is synchronous:
there is no `async`, `await` or `Promise` anywhere in the library.

This shape lets bundlers drop entire modules when they are unused. For example,
an app that only reads the AA threshold bundles a single constant instead of
the color-science code. CAM16 math itself is not evaluated at build time —
minifiers cannot constant-fold `Math.pow` chains across modules — but pure
exports such as `AA`, `AAA`, `LARGE` and `UI` are folded to literals.

## Quick start

```ts
import { getContrastReport } from "kolorize/contrast";
import { Hct } from "kolorize/hct";

const brand = Hct.hex("#0be07d");
const darkerBrand = Hct.from(brand.hue, brand.chroma, 40);

console.log(darkerBrand.hex.hex);
console.log(getContrastReport(darkerBrand, "#ffffff").passesAA);
```

## Correct a color pair

`correctColorPair` adjusts both layers and returns the final contrast report.
Choose which layer should be tone-adjusted to meet the target. `strength`
controls how much tone/chroma are softened and how strongly the colors are
harmonized.

```ts
import { correctColorPair } from "kolorize/correction";

const result = correctColorPair("#00ff40", "#ff0000", {
	role: "upper",
	minContrast: 4.5,
	strength: "medium",
});

console.log(result.upper.corrected.hex.hex);
console.log(result.under.corrected.hex.hex);
console.log(result.contrast.ratio);
console.log(result.contrast.passesAA);
```

Use `correctColor` when adjusting one color against a fixed color:

```ts
import { correctColor } from "kolorize/correction";

const result = correctColor("#0be07d", {
	against: "#ffffff",
	role: "upper",
	minContrast: 4.5,
	strength: "soft",
});

console.log(result.corrected.hex.hex);
console.log(result.contrast?.passesAA);
```

Available correction strengths are `"soft"`, `"medium"`, and `"strong"`.
Explicit `toneRange` and `chromaRange` options can further tailor a correction.

The numeric enums exported by `kolorize/correction` can be used instead of the
string literals. They are plain `as const` objects, so no runtime enum wrapper
is emitted:

```ts
import { correctColor, Layer, Preference, Strength } from "kolorize/correction";

const result = correctColor("#00ff40", {
	against: "#ff0000",
	strength: Strength.Medium,
	role: Layer.Upper,
	prefer: Preference.Closest,
	minContrast: 4.5,
});
```

Contrast correction solves the required tone directly from the WCAG equation
instead of scanning a tone ladder, so its cost does not grow with the requested
ratio or the configured step.

## Validate contrast

Reports include the measured ratio and checks for normal text, large text, and
user-interface elements. Translucent colors are composited in layer order:
`upper` over `under`.

```ts
import { getContrastReport, meetsContrast } from "kolorize/contrast";

const report = getContrastReport("#10261b", "#ffffff");

console.log(report.ratio);
console.log(report.passesAA);
console.log(meetsContrast("#10261b", "#ffffff", 7));
```

The thresholds are also exported as scalars for build-time folding:

```ts
import { AA, AAA, LARGE, UI } from "kolorize/contrast";

console.log(AA); // 4.5, emitted as a literal by minifiers
```

## Explore alternatives

Suggestions are sorted by contrast ratio. Set the candidate's layer with
`role`, then filter to a minimum ratio if needed.

```ts
import { suggestContrastColors } from "kolorize/suggestions";

const alternatives = suggestContrastColors("#0be07d", {
	role: "upper",
	count: 5,
	minRatio: 4.5,
});

for (const suggestion of alternatives) {
	console.log(suggestion.hex, suggestion.ratio);
}
```

## Generate themes

`createTheme` derives memoized tonal palettes and light/dark semantic roles
from one primary seed. Secondary, tertiary, neutral, neutral-variant, and error
palettes can be overridden without replacing the defaults for other roles.

```ts
import { createTheme } from "kolorize/theme";

const theme = createTheme("#6750a4", {
	paletteSeeds: { secondary: "#00a884" },
});

console.log(theme.schemes.light.primary.hex.hex);
console.log(theme.schemes.dark.surface.hex.hex);
```

Only requested palette tones are rendered, and repeat requests reuse the same
immutable `Hct` color instance.

For a custom scheme, extend `Scheme` and override only the role getter you want
to change. `createTheme` passes the seed, mode, and shared palettes to the
custom class for both light and dark schemes:

```ts
import { createTheme, Scheme } from "kolorize/theme";

class BrandScheme extends Scheme {
  override get primary() {
    return this.palettes.primary.getTone(this.mode === "light" ? 35 : 85);
  }
}

const brandTheme = createTheme("#6750a4", { scheme: BrandScheme });
```

`LightScheme` and `DarkScheme` are also exported as the built-in defaults.

Choose a built-in color variant by passing its scheme class. The supported
variants are `SchemeMonochrome`, `SchemeNeutral`, `SchemeTonalSpot`,
`SchemeVibrant`, `SchemeExpressive`, `SchemeFidelity`, `SchemeContent`,
`SchemeRainbow`, `SchemeFruitSalad`, `SchemeCmf`, `SchemeSoft`, `SchemeMuted`,
`SchemeWarm`, `SchemeCool`, and `SchemeHighContrast`:

```ts
import { createTheme, SchemeTonalSpot } from "kolorize/theme";

const materialTheme = createTheme("#744c9d", {
	scheme: SchemeTonalSpot,
});

console.log(materialTheme.schemes.light.primary.hex.hex);
console.log(materialTheme.schemes.dark.primary.hex.hex);
```

Variant palettes are generated separately for light and dark modes. The
top-level `theme.palettes` contains the light-mode palettes; use
`theme.schemes.light.palettes` or `theme.schemes.dark.palettes` to inspect the
palettes for a specific mode. `SchemeCmf` also accepts extra source colors with
`sourceColors`, where the primary seed remains the first source:

```ts
import { createTheme, SchemeCmf } from "kolorize/theme";

const cmfTheme = createTheme("#6750a4", {
	scheme: SchemeCmf,
	sourceColors: ["#00a884"],
});
```

Add arbitrary named color palettes alongside the standard roles. Both light
and dark schemes share these palettes, and custom schemes can use them to
derive their role colors:

```ts
class ExtendedScheme extends Scheme {
  override get primary() {
    return this.tone("brand", 35, 85);
  }
}

const extendedTheme = createTheme("#6750a4", {
  scheme: ExtendedScheme,
  additionalPaletteSeeds: {
    brand: "#00a884",
    campaign: "#b3261e",
  },
});

console.log(
  extendedTheme.schemes.light.palettes["campaign"].getTone(40).hex.hex,
);
```

## Shared color helpers

Theme schemes expose the pure color math they use internally, so custom schemes
can reuse it instead of copying it:

```ts
import {
	colorTemperature,
	fixDislikedColor,
	isDislikedColor,
	normalizeHue,
	rotateHue,
} from "kolorize/theme";

normalizeHue(-30); // 330
rotateHue(100, [0, 200, 360], [20, -20]); // 120
colorTemperature("#ff0000") > colorTemperature("#0000ff"); // true
isDislikedColor("#9b9166"); // true
fixDislikedColor("#9b9166").tone; // 70
```

`analogousColors`, `complementColor`, `createColorRelations`, `piecewiseHue`,
`piecewiseValue`, and `errorPaletteHue` are available from the same module.
`createColorRelations(seed)` caches the 361 hue samples for one seed; the
standalone helpers create their own cache on each call.

Hue harmonization used by the corrector is also public:

```ts
import { harmonizeHue } from "kolorize/correction";

harmonizeHue(350, 10, 15); // 0
```

## Performance notes

- Contrast ratios take packed ARGB integers internally; the string-to-ARGB
  conversion happens once at the API boundary.
- The default opaque-white backdrop is a constant, so fully opaque pairs never
  allocate or re-parse a backdrop color.
- Tone correction is O(1): the WCAG equation is inverted and the result is
  converted to CIE L* directly.
- Suggestion generation inspects at most fourteen constant-size candidates rather
  than materialising a full tonal ladder.

## Development

```sh
npm test
npm run typecheck
npm run check
```

## Benchmarks

Para comparar las operaciones comunes de HCT y contraste con otras bibliotecas,
consulta [`bench/README.md`](./bench/README.md).

Kolorize is licensed under the [MIT License](./LICENSE).
