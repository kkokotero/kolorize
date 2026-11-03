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

## Development

```sh
npm test
npm run typecheck
npm run check
```

Kolorize is licensed under the [MIT License](./LICENSE).
