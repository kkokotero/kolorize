/**
 * Forward and inverse CAM16 scalar transforms.
 *
 * @module internal/core/hct/cam16
 */

import { clamp, luminanceFromLinear } from "../channels";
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
} from "../constants";
import type { HueFactors, Triple } from "./types";

/** Signed CAM16 nonlinear cone response. */
export function nonlinearResponse(value: number): number {
	const response = ((BASE_FL * Math.abs(value)) / 100) ** 0.42;
	return ((value < 0 ? -1 : 1) * 400 * response) / (response + 27.13);
}

/** Forward CAM16 hue and chroma from linear-light sRGB. */
export function forwardCam16Linear(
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
export function cam16HueFromLinear(
	red: number,
	green: number,
	blue: number,
): number {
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
export function hueFactors(hue: number): HueFactors {
	const radians = hue * DEG_TO_RAD;
	return {
		sin: Math.sin(radians),
		cos: Math.cos(radians),
		p1: 0.25 * (Math.cos(radians + 2) + 3.8) * CONSTANT_P1,
	};
}

/** Reverses the signed nonlinear cone response. */
export function inverseConeResponse(value: number): number {
	const magnitude = Math.min(Math.abs(value) / 1403, 399.9);
	return (
		((value < 0 ? -100 : 100) / BASE_FL) *
		((27.13 * magnitude) / (400 - magnitude)) ** (1 / 0.42)
	);
}

/** Writes linear sRGB into the caller-provided buffer. */
export function inverseCam16ToBuffer(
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

/** Tests whether linear RGB channels lie inside the sRGB cube. */
export function isInGamut(buffer: Triple): boolean {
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
export function fitLightnessForY(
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
