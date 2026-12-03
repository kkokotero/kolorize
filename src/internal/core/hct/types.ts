/** Three linear-light RGB channels. */
export type Triple = [number, number, number];

/** A color point on a constant-luminance gamut plane. */
export type Vertex = { rgb: Triple; hue: number };

/** Hue-dependent factors reused by inverse CAM16 transforms. */
export type HueFactors = { sin: number; cos: number; p1: number };
