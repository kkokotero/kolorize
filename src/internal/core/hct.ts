/**
 * Pure, scalar HCT color-science core.
 *
 * Public functions in this module return a single number. Internal helpers use
 * local tuples and arrays only; no module state is mutated, so the whole module
 * is safe for dead-code elimination and literal folding.
 *
 * @module internal/core/hct
 */

import {
	clamp,
	gammaCompress,
	linearizeByte,
	linearizeChannel,
	luminanceFromLinear,
	luminanceFromTone,
	toneFromLuminance,
} from "./channels";
import {
	ADAPTATION,
	BASE_FL,
	BACKGROUND_FACTOR_Z,
	BACKGROUND_NBB,
	CHROMA_FACTOR_KC,
	CONE_TO_RGB,
	CONSTANT_P1,
	DEG_TO_RAD,
	SRGB_TO_CONE,
	SURROUND_CC,
	WHITE_POINT_AW,
} from "./constants";

type Triple = [number, number, number];
type Vertex = { rgb: Triple; hue: number };
type HueFactors = { sin: number; cos: number; p1: number };

/** Signed CAM16 nonlinear cone response. */
function nonlinearResponse(value: number): number {
	const response = ((BASE_FL * Math.abs(value)) / 100) ** 0.42;
	return ((value < 0 ? -1 : 1) * 400 * response) / (response + 27.13);
}

/** Forward CAM16 hue and chroma from linear-light sRGB. */
function forwardCam16Linear(
	red: number,
	green: number,
	blue: number,
): [number, number] {
	const cone0 =
		SRGB_TO_CONE[0] * red + SRGB_TO_CONE[1] * green + SRGB_TO_CONE[2] * blue;
	const cone1 =
		SRGB_TO_CONE[3] * red + SRGB_TO_CONE[4] * green + SRGB_TO_CONE[5] * blue;
	const cone2 =
		SRGB_TO_CONE[6] * red + SRGB_TO_CONE[7] * green + SRGB_TO_CONE[8] * blue;

	const a0 = nonlinearResponse(ADAPTATION[0] * cone0 * 100);
	const a1 = nonlinearResponse(ADAPTATION[1] * cone1 * 100);
	const a2 = nonlinearResponse(ADAPTATION[2] * cone2 * 100);

	const redGreen = (11 * a0 - 12 * a1 + a2) / 11;
	const yellowBlue = (a0 + a1 - 2 * a2) / 9;

	let hue = Math.atan2(yellowBlue, redGreen) / DEG_TO_RAD;
	if (hue < 0) hue += 360;

	const lightness =
		100 *
		Math.max(
			0,
			(((40 * a0 + 20 * a1 + a2) / 20) * BACKGROUND_NBB) / WHITE_POINT_AW,
		) **
			(SURROUND_CC * BACKGROUND_FACTOR_Z);

	const eccentricityHue = (hue < 20.14 ? hue + 360 : hue) * DEG_TO_RAD;
	const eccentricity = 0.25 * (Math.cos(eccentricityHue + 2) + 3.8);
	const radial =
		(CONSTANT_P1 *
			eccentricity *
			Math.sqrt(redGreen * redGreen + yellowBlue * yellowBlue)) /
		((20 * a0 + 20 * a1 + 21 * a2) / 20 + 0.305);

	return [hue, radial ** 0.9 * CHROMA_FACTOR_KC * Math.sqrt(lightness / 100)];
}

/** CAM16 hue in degrees from linear-light sRGB. */
function cam16HueFromLinear(red: number, green: number, blue: number): number {
	const cone0 =
		SRGB_TO_CONE[0] * red + SRGB_TO_CONE[1] * green + SRGB_TO_CONE[2] * blue;
	const cone1 =
		SRGB_TO_CONE[3] * red + SRGB_TO_CONE[4] * green + SRGB_TO_CONE[5] * blue;
	const cone2 =
		SRGB_TO_CONE[6] * red + SRGB_TO_CONE[7] * green + SRGB_TO_CONE[8] * blue;
	const a0 = nonlinearResponse(ADAPTATION[0] * cone0 * 100);
	const a1 = nonlinearResponse(ADAPTATION[1] * cone1 * 100);
	const a2 = nonlinearResponse(ADAPTATION[2] * cone2 * 100);
	const redGreen = (11 * a0 - 12 * a1 + a2) / 11;
	const yellowBlue = (a0 + a1 - 2 * a2) / 9;
	const hue = Math.atan2(yellowBlue, redGreen) / DEG_TO_RAD;
	return hue < 0 ? hue + 360 : hue;
}

/** Hue-dependent factors reused by inverse CAM16 transforms. */
function hueFactors(hue: number): HueFactors {
	const radians = hue * DEG_TO_RAD;
	return {
		sin: Math.sin(radians),
		cos: Math.cos(radians),
		p1: 0.25 * (Math.cos(radians + 2) + 3.8) * CONSTANT_P1,
	};
}

/** Reverses the signed nonlinear cone response. */
function inverseConeResponse(value: number): number {
	const magnitude = Math.min(Math.abs(value) / 1403, 399.9);
	return (
		((value < 0 ? -100 : 100) / BASE_FL) *
		((27.13 * magnitude) / (400 - magnitude)) ** (1 / 0.42)
	);
}

/** Writes linear sRGB into the caller-provided buffer. */
function inverseCam16ToBuffer(
	lightness: number,
	chroma: number,
	factors: HueFactors,
	buffer: Triple,
): void {
	const normalized = lightness / 100;
	const t =
		((lightness !== 0 ? chroma / Math.sqrt(normalized) : 0) /
			CHROMA_FACTOR_KC) **
		(1 / 0.9);
	const p2 =
		(WHITE_POINT_AW * normalized ** (1 / (SURROUND_CC * BACKGROUND_FACTOR_Z))) /
		BACKGROUND_NBB;
	const gamma =
		(23 * (p2 + 0.305) * t) /
		(23 * factors.p1 + 11 * t * factors.cos + 108 * t * factors.sin);
	const a = gamma * factors.cos;
	const b = gamma * factors.sin;

	const coneX = inverseConeResponse(460 * p2 + 451 * a + 288 * b);
	const coneY = inverseConeResponse(460 * p2 - 891 * a - 261 * b);
	const coneZ = inverseConeResponse(460 * p2 - 220 * a - 6300 * b);

	buffer[0] =
		CONE_TO_RGB[0] * coneX + CONE_TO_RGB[1] * coneY + CONE_TO_RGB[2] * coneZ;
	buffer[1] =
		CONE_TO_RGB[3] * coneX + CONE_TO_RGB[4] * coneY + CONE_TO_RGB[5] * coneZ;
	buffer[2] =
		CONE_TO_RGB[6] * coneX + CONE_TO_RGB[7] * coneY + CONE_TO_RGB[8] * coneZ;
}

/**
 * Tests whether linear RGB channels lie inside the sRGB cube.
 *
 * @param buffer - Three linear-light channels.
 * @returns `true` when every channel is in `[0, 1.0001]`.
 */
function isInGamut(buffer: Triple): boolean {
	return (
		buffer[0] >= 0 &&
		buffer[0] <= 1.0001 &&
		buffer[1] >= 0 &&
		buffer[1] <= 1.0001 &&
		buffer[2] >= 0 &&
		buffer[2] <= 1.0001
	);
}

/** Fits CAM16 lightness to a target relative luminance. */
function fitLightnessForY(
	chroma: number,
	targetY: number,
	factors: HueFactors,
	buffer: Triple,
	maxIterations = 5,
): number {
	let lightness = Math.min(100, Math.sqrt(targetY * 100) * 11);
	for (let iteration = 0; iteration < maxIterations; iteration++) {
		inverseCam16ToBuffer(lightness, chroma, factors, buffer);
		const calculated = luminanceFromLinear(buffer[0]!, buffer[1]!, buffer[2]!);
		if (Math.abs(calculated - targetY) <= 1e-8 || calculated <= 0) {
			return lightness;
		}
		const next =
			lightness - ((calculated - targetY) * lightness) / (2 * calculated);
		if (!Number.isFinite(next) || next < 0 || next > 100) {
			lightness = clamp(next, 0, 100);
			break;
		}
		lightness = next;
	}
	inverseCam16ToBuffer(lightness, chroma, factors, buffer);
	return lightness;
}

const TWO_PI = 2 * Math.PI;

/**
 * Normalizes an angle to `[0, 2π)`.
 *
 * @param angle - Angle in radians.
 * @returns The equivalent positive angle.
 */
function normalizeRadians(angle: number): number {
	return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Tests whether `b` lies on the counterclockwise arc from `a` to `c`.
 *
 * @param a - Start angle in radians.
 * @param b - Angle to test.
 * @param c - End angle in radians.
 * @returns `true` when `b` is inside the forward arc.
 */
function isBetweenOnHueCircle(a: number, b: number, c: number): boolean {
	return normalizeRadians(b - a) < normalizeRadians(c - a);
}

/** Intersections of the constant-luminance plane with the sRGB cube. */
function getLuminancePlaneVertices(targetY: number): Vertex[] {
	const vertices: Vertex[] = [];
	const weights = [0.2126, 0.7152, 0.0722] as const;
	for (let axis = 0; axis < 3; axis++) {
		const firstAxis = axis === 0 ? 1 : axis === 1 ? 2 : 0;
		const secondAxis = axis === 0 ? 2 : axis === 1 ? 0 : 1;
		for (let index = 0; index < 4; index++) {
			const first = index < 2 ? 0 : 1;
			const second = index % 2;
			const rgb: Triple = [0, 0, 0];
			rgb[firstAxis] = first;
			rgb[secondAxis] = second;
			rgb[axis] =
				(targetY -
					first * weights[firstAxis]! -
					second * weights[secondAxis]!) /
				weights[axis]!;
			if (rgb[axis]! < 0 || rgb[axis]! > 1) continue;
			vertices.push({
				rgb,
				hue: (cam16HueFromLinear(rgb[0]!, rgb[1]!, rgb[2]!) * Math.PI) / 180,
			});
		}
	}
	return vertices;
}

/** Finds the polygon edge that brackets the requested hue. */
function findBoundarySegment(
	vertices: Vertex[],
	targetHue: number,
): [Vertex, Vertex] {
	let left = vertices[0]!;
	let right = left;
	let leftHue = left.hue;
	let rightHue = leftHue;
	let uncut = true;
	for (let i = 1; i < vertices.length; i++) {
		const midpoint = vertices[i]!;
		if (uncut || isBetweenOnHueCircle(leftHue, midpoint.hue, rightHue)) {
			uncut = false;
			if (isBetweenOnHueCircle(leftHue, targetHue, midpoint.hue)) {
				right = midpoint;
				rightHue = midpoint.hue;
			} else {
				left = midpoint;
				leftHue = midpoint.hue;
			}
		}
	}
	return [left, right];
}

/**
 * Encodes a linear channel as a fractional 8-bit sRGB value.
 *
 * @param linear - Linear-light channel.
 * @returns Encoded value in `[0, 255]`, before rounding.
 */
function encodedChannelValue(linear: number): number {
	const clamped = clamp(linear, 0, 1);
	const encoded =
		clamped <= 0.0031308
			? clamped * 12.92
			: 1.055 * clamped ** (1 / 2.4) - 0.055;
	return encoded * 255;
}

/**
 * Interpolates two RGB points to a chosen value on one channel.
 *
 * @param source - Start point.
 * @param target - End point.
 * @param axis - Channel index to constrain.
 * @param coordinate - Desired value on that channel.
 * @returns A new three-channel point on the segment.
 */
function setChannelCoordinate(
	source: Triple,
	target: Triple,
	axis: number,
	coordinate: number,
): Triple {
	const proportion =
		(coordinate - source[axis]!) / (target[axis]! - source[axis]!);
	return [
		source[0]! + (target[0]! - source[0]!) * proportion,
		source[1]! + (target[1]! - source[1]!) * proportion,
		source[2]! + (target[2]! - source[2]!) * proportion,
	];
}

/** Narrows a gamut edge to the encoded byte-rounding planes. */
function refineToEncodedBoundary(
	segment: [Vertex, Vertex],
	targetHue: number,
): Triple {
	let left = segment[0].rgb;
	let right = segment[1].rgb;
	let leftHue = segment[0].hue;

	for (let axis = 0; axis < 3; axis++) {
		const leftValue = left[axis]!;
		const rightValue = right[axis]!;
		if (leftValue === rightValue) continue;

		let leftPlane: number;
		let rightPlane: number;
		if (leftValue < rightValue) {
			leftPlane = Math.floor(encodedChannelValue(leftValue) - 0.5);
			rightPlane = Math.ceil(encodedChannelValue(rightValue) - 0.5);
		} else {
			leftPlane = Math.ceil(encodedChannelValue(leftValue) - 0.5);
			rightPlane = Math.floor(encodedChannelValue(rightValue) - 0.5);
		}

		for (let iteration = 0; iteration < 8; iteration++) {
			if (Math.abs(rightPlane - leftPlane) <= 1) break;
			const middlePlane = Math.floor((leftPlane + rightPlane) / 2);
			const coordinate = linearizeChannel(middlePlane + 0.5);
			const midpoint = setChannelCoordinate(left, right, axis, coordinate);
			const midHue =
				(cam16HueFromLinear(midpoint[0]!, midpoint[1]!, midpoint[2]!) *
					Math.PI) /
				180;
			if (isBetweenOnHueCircle(leftHue, targetHue, midHue)) {
				right = midpoint;
				rightPlane = middlePlane;
			} else {
				left = midpoint;
				leftHue = midHue;
				leftPlane = middlePlane;
			}
		}
	}

	return [
		(left[0]! + right[0]!) / 2,
		(left[1]! + right[1]!) / 2,
		(left[2]! + right[2]!) / 2,
	];
}

/** Maximum in-gamut chroma at a hue / luminance plane. */
function solveGamutBoundary(
	hue: number,
	targetY: number,
	buffer: Triple,
): number | undefined {
	const vertices = getLuminancePlaneVertices(targetY);
	if (vertices.length < 2) return undefined;
	const targetHue = (hue * Math.PI) / 180;
	const segment = findBoundarySegment(vertices, targetHue);
	const boundary = refineToEncodedBoundary(segment, targetHue);
	buffer[0] = boundary[0]!;
	buffer[1] = boundary[1]!;
	buffer[2] = boundary[2]!;
	return forwardCam16Linear(boundary[0]!, boundary[1]!, boundary[2]!)[1];
}

/** Resolves requested HCT coordinates into an in-gamut representation. */
function resolveChromaAndTone(
	hue: number,
	chroma: number,
	targetY: number,
	buffer: Triple,
): { chroma: number; lightnessJ: number; rgbValue?: number } {
	if (chroma < 0.0001) {
		const gray = gammaCompress(targetY);
		return {
			chroma: 0,
			lightnessJ: Math.sqrt(targetY * 100) * 11,
			rgbValue: (gray << 16) | (gray << 8) | gray,
		};
	}

	const factors = hueFactors(hue);
	const initialJ = fitLightnessForY(chroma, targetY, factors, buffer);
	if (isInGamut(buffer)) {
		return { chroma, lightnessJ: initialJ };
	}

	const resolved = solveGamutBoundary(hue, targetY, buffer);
	if (resolved !== undefined) {
		const red = gammaCompress(buffer[0]!);
		const green = gammaCompress(buffer[1]!);
		const blue = gammaCompress(buffer[2]!);
		return {
			chroma: chroma - resolved < 0.05 ? chroma : resolved,
			lightnessJ: initialJ,
			rgbValue: (red << 16) | (green << 8) | blue,
		};
	}

	let low = 0;
	let high = chroma;
	for (let iteration = 0; iteration < 8; iteration++) {
		const midpoint = (low + high) / 2;
		fitLightnessForY(midpoint, targetY, factors, buffer, 2);
		if (isInGamut(buffer)) low = midpoint;
		else high = midpoint;
	}
	return {
		chroma: low,
		lightnessJ: fitLightnessForY(low, targetY, factors, buffer),
	};
}

/**
 * Gamma-compresses and packs three linear channels into `0xRRGGBB`.
 *
 * @param buffer - Three linear-light channels.
 * @returns Packed unsigned 24-bit RGB value.
 */
function packBuffer(buffer: Triple): number {
	return (
		((gammaCompress(buffer[0]!) & 255) << 16) |
		((gammaCompress(buffer[1]!) & 255) << 8) |
		(gammaCompress(buffer[2]!) & 255)
	);
}

/** Renders HCT coordinates once, returning RGB and the resolved chroma. */
function renderHctDetailed(
	hue: number,
	chroma: number,
	tone: number,
): { rgb: number; chroma: number } {
	const clampedTone = clamp(tone, 0, 100);
	if (clampedTone === 0 || clampedTone === 100) {
		return { rgb: clampedTone === 0 ? 0 : 0xffffff, chroma: 0 };
	}
	const buffer: Triple = [0, 0, 0];
	const resolved = resolveChromaAndTone(
		hue,
		chroma,
		luminanceFromTone(clampedTone),
		buffer,
	);
	return {
		rgb: resolved.rgbValue ?? packBuffer(buffer),
		chroma: resolved.chroma,
	};
}

/**
 * Encodes HCT coordinates once, returning both the color and its resolved
 * chroma after gamut mapping.
 *
 * @param hue - Hue angle in degrees; wrapped into `[0, 360)`.
 * @param chroma - Requested CAM16 chroma; reduced when outside sRGB.
 * @param tone - CIE L* tone, clamped to `[0, 100]`.
 * @param alpha - Opacity in `[0, 1]`. Defaults to `1`.
 * @returns Packed ARGB value and the chroma that actually fits sRGB.
 */
export function encodeHctDetailed(
	hue: number,
	chroma: number,
	tone: number,
	alpha = 1,
): { argb: number; chroma: number } {
	const h = ((hue % 360) + 360) % 360;
	const c = Math.max(0, chroma);
	const t = clamp(tone, 0, 100);
	const alphaByte = clamp(Math.round(alpha * 255), 0, 255) & 255;
	const rendered = renderHctDetailed(h, c, t);
	return {
		argb: (alphaByte << 24) | rendered.rgb,
		chroma: rendered.chroma,
	};
}

/**
 * Encodes HCT coordinates as a packed ARGB integer.
 *
 * @param hue - Hue angle in degrees; wrapped into `[0, 360)`.
 * @param chroma - Requested CAM16 chroma; reduced when outside sRGB.
 * @param tone - CIE L* tone, clamped to `[0, 100]`.
 * @param alpha - Opacity in `[0, 1]`. Defaults to `1`.
 * @returns Packed ARGB value in `0xAARRGGBB` form.
 *
 * @example
 * ```ts
 * argbFromHct(155.5, 72.7, 79); // 0xff0be07d (approximately)
 * ```
 */
export function argbFromHct(
	hue: number,
	chroma: number,
	tone: number,
	alpha = 1,
): number {
	return encodeHctDetailed(hue, chroma, tone, alpha).argb;
}

/**
 * Decodes a packed ARGB color into all three HCT coordinates in one forward
 * CAM16 pass.
 *
 * @param argb - Packed ARGB integer.
 * @returns Hue in degrees, CAM16 chroma and CIE L* tone.
 */
export function decodeHctFromArgb(argb: number): {
	hue: number;
	chroma: number;
	tone: number;
} {
	const red = linearizeByte((argb >> 16) & 255);
	const green = linearizeByte((argb >> 8) & 255);
	const blue = linearizeByte(argb & 255);
	const [hue, chroma] = forwardCam16Linear(red, green, blue);
	return {
		hue,
		chroma,
		tone: toneFromLuminance(luminanceFromLinear(red, green, blue)),
	};
}

/**
 * CAM16 hue of a packed ARGB color.
 *
 * @param argb - Packed ARGB integer.
 * @returns Hue in `[0, 360)` degrees.
 */
export function hctHueFromArgb(argb: number): number {
	return decodeHctFromArgb(argb).hue;
}

/**
 * CAM16 chroma of a packed ARGB color.
 *
 * @param argb - Packed ARGB integer.
 * @returns Perceived colorfulness in CAM16 units.
 */
export function hctChromaFromArgb(argb: number): number {
	return decodeHctFromArgb(argb).chroma;
}

/**
 * CIE L* tone of a packed ARGB color.
 *
 * Unlike hue and chroma, tone depends only on relative luminance and does not
 * require a CAM16 forward transform.
 *
 * @param argb - Packed ARGB integer.
 * @returns Tone in `[0, 100]`.
 */
export function hctToneFromArgb(argb: number): number {
	const red = linearizeByte((argb >> 16) & 255);
	const green = linearizeByte((argb >> 8) & 255);
	const blue = linearizeByte(argb & 255);
	return toneFromLuminance(luminanceFromLinear(red, green, blue));
}
