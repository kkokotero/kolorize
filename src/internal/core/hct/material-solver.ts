/*
 * Copyright 2021 Google LLC
 * Copyright 2026 Panmdaa
 * Derived from Material Color Utilities and adapted for kolorize.
 * SPDX-License-Identifier: Apache-2.0
 */

import {
	BACKGROUND_FACTOR_Z,
	BACKGROUND_NBB,
	SURROUND_CC,
	WHITE_POINT_AW,
	WHITE_POINT_Y,
} from "../constants/cam16";
import { linearizeByte } from "../channels";
import { forwardCam16Linear } from "./cam16";
import { linearizeSrgbChannel } from "../../../hct/color-science/srgb";

type Vector = [number, number, number];

const Y_FROM_LINRGB: Vector = [0.2126, 0.7152, 0.0722];
const SCALED_DISCOUNT_FROM_LINRGB: Vector[] = [
	[0.001200833568784504, 0.002389694492170889, 0.0002795742885861124],
	[0.0005891086651375999, 0.0029785502573438758, 0.0003270666104008398],
	[0.00010146692491640572, 0.0005364214359186694, 0.0032979401770712076],
];
const LINRGB_FROM_SCALED_DISCOUNT: Vector[] = [
	[1373.2198709594231, -1100.4251190754821, -7.278681089101213],
	[-271.815969077903, 559.6580465940733, -32.46047482791194],
	[1.9622899599665666, -57.173814538844006, 308.7233197812385],
];
const CRITICAL_PLANES = Array.from({ length: 255 }, (_, index) =>
	linearizeSrgbChannel(index + 0.5) * 100,
);
const WHITE_POINT_N = WHITE_POINT_Y;
const WHITE_POINT_C = SURROUND_CC;
const WHITE_POINT_NC = 1;

function matrixMultiply(vector: Vector, matrix: Vector[]): Vector {
	return [
		vector[0] * matrix[0]![0] +
			vector[1] * matrix[0]![1] +
			vector[2] * matrix[0]![2],
		vector[0] * matrix[1]![0] +
			vector[1] * matrix[1]![1] +
			vector[2] * matrix[1]![2],
		vector[0] * matrix[2]![0] +
			vector[1] * matrix[2]![1] +
			vector[2] * matrix[2]![2],
	];
}

function chromaticAdaptation(component: number): number {
	const response = Math.abs(component) ** 0.42;
	return ((component < 0 ? -1 : 1) * 400 * response) / (response + 27.13);
}

function hueOf(linearRgb: Vector): number {
	const scaledDiscount = matrixMultiply(
		linearRgb,
		SCALED_DISCOUNT_FROM_LINRGB,
	);
	const red = chromaticAdaptation(scaledDiscount[0]);
	const green = chromaticAdaptation(scaledDiscount[1]);
	const blue = chromaticAdaptation(scaledDiscount[2]);
	const a = (11 * red - 12 * green + blue) / 11;
	const b = (red + green - 2 * blue) / 9;
	return Math.atan2(b, a);
}

function sanitizeRadians(angle: number): number {
	return (angle + Math.PI * 8) % (Math.PI * 2);
}

function areInCyclicOrder(a: number, b: number, c: number): boolean {
	return sanitizeRadians(b - a) < sanitizeRadians(c - a);
}

function nthVertex(y: number, index: number): Vector | undefined {
	const coordinateA = index % 4 <= 1 ? 0 : 100;
	const coordinateB = index % 2 === 0 ? 0 : 100;
	if (index < 4) {
		const green = coordinateA;
		const blue = coordinateB;
		const red =
			(y - green * Y_FROM_LINRGB[1] - blue * Y_FROM_LINRGB[2]) /
			Y_FROM_LINRGB[0];
		return isBounded(red) ? [red, green, blue] : undefined;
	}
	if (index < 8) {
		const blue = coordinateA;
		const red = coordinateB;
		const green =
			(y - red * Y_FROM_LINRGB[0] - blue * Y_FROM_LINRGB[2]) /
			Y_FROM_LINRGB[1];
		return isBounded(green) ? [red, green, blue] : undefined;
	}
	const red = coordinateA;
	const green = coordinateB;
	const blue =
		(y - red * Y_FROM_LINRGB[0] - green * Y_FROM_LINRGB[1]) /
		Y_FROM_LINRGB[2];
	return isBounded(blue) ? [red, green, blue] : undefined;
}

function isBounded(value: number): boolean {
	return value >= 0 && value <= 100;
}

function bisectToSegment(y: number, targetHue: number): [Vector, Vector] {
	let left: Vector = [-1, -1, -1];
	let right: Vector = left;
	let leftHue = 0;
	let rightHue = 0;
	let initialized = false;
	let uncut = true;
	for (let index = 0; index < 12; index++) {
		const midpoint = nthVertex(y, index);
		if (midpoint === undefined) continue;
		const midpointHue = hueOf(midpoint);
		if (!initialized) {
			left = midpoint;
			right = midpoint;
			leftHue = midpointHue;
			rightHue = midpointHue;
			initialized = true;
			continue;
		}
		if (uncut || areInCyclicOrder(leftHue, midpointHue, rightHue)) {
			uncut = false;
			if (areInCyclicOrder(leftHue, targetHue, midpointHue)) {
				right = midpoint;
				rightHue = midpointHue;
			} else {
				left = midpoint;
				leftHue = midpointHue;
			}
		}
	}
	return [left, right];
}

function setCoordinate(
	source: Vector,
	coordinate: number,
	target: Vector,
	axis: number,
): Vector {
	const proportion =
		(coordinate - source[axis]!) / (target[axis]! - source[axis]!);
	return [
		source[0] + (target[0] - source[0]) * proportion,
		source[1] + (target[1] - source[1]) * proportion,
		source[2] + (target[2] - source[2]) * proportion,
	];
}

function trueDelinearized(linearRgb100: number): number {
	const normalized = linearRgb100 / 100;
	return (normalized <= 0.0031308
		? normalized * 12.92
		: 1.055 * normalized ** (1 / 2.4) - 0.055) * 255;
}

function bisectToLimit(y: number, targetHue: number): Vector {
	const [segmentLeft, segmentRight] = bisectToSegment(y, targetHue);
	let left = segmentLeft;
	let leftHue = hueOf(left);
	let right = segmentRight;
	for (let axis = 0; axis < 3; axis++) {
		if (left[axis] === right[axis]) continue;
		let leftPlane = Math.ceil(trueDelinearized(left[axis]!) - 0.5);
		let rightPlane = Math.floor(trueDelinearized(right[axis]!) - 0.5);
		if (left[axis]! < right[axis]!) {
			leftPlane = Math.floor(trueDelinearized(left[axis]!) - 0.5);
			rightPlane = Math.ceil(trueDelinearized(right[axis]!) - 0.5);
		}
		for (let iteration = 0; iteration < 8; iteration++) {
			if (Math.abs(rightPlane - leftPlane) <= 1) break;
			const middlePlane = Math.floor((leftPlane + rightPlane) / 2);
			const middle = setCoordinate(
				left,
				CRITICAL_PLANES[middlePlane]!,
				right,
				axis,
			);
			const middleHue = hueOf(middle);
			if (areInCyclicOrder(leftHue, targetHue, middleHue)) {
				right = middle;
				rightPlane = middlePlane;
			} else {
				left = middle;
				leftHue = middleHue;
				leftPlane = middlePlane;
			}
		}
	}
	return [
		(left[0] + right[0]) / 2,
		(left[1] + right[1]) / 2,
		(left[2] + right[2]) / 2,
	];
}

function inverseChromaticAdaptation(adapted: number): number {
	const magnitude = Math.abs(adapted);
	const base = Math.max(0, (27.13 * magnitude) / (400 - magnitude));
	return (adapted < 0 ? -1 : 1) * base ** (1 / 0.42);
}

function findResultByJ(hueRadians: number, chroma: number, y: number): number {
	let j = Math.sqrt(y) * 11;
	const tInnerCoefficient =
		1 / (1.64 - 0.29 ** WHITE_POINT_N) ** 0.73;
	const eccentricity = 0.25 * (Math.cos(hueRadians + 2) + 3.8);
	const p1 =
		eccentricity * (50_000 / 13) * WHITE_POINT_NC * BACKGROUND_NBB;
	const hueSin = Math.sin(hueRadians);
	const hueCos = Math.cos(hueRadians);
	for (let iteration = 0; iteration < 5; iteration++) {
		const jNormalized = j / 100;
		const alpha = chroma === 0 || j === 0 ? 0 : chroma / Math.sqrt(jNormalized);
		const t = (alpha * tInnerCoefficient) ** (1 / 0.9);
		const ac =
			WHITE_POINT_AW *
			jNormalized ** (1 / WHITE_POINT_C / BACKGROUND_FACTOR_Z);
		const p2 = ac / BACKGROUND_NBB;
		const gamma =
			(23 * (p2 + 0.305) * t) /
			(23 * p1 + 11 * t * hueCos + 108 * t * hueSin);
		const a = gamma * hueCos;
		const b = gamma * hueSin;
		const redAdapted = (460 * p2 + 451 * a + 288 * b) / 1403;
		const greenAdapted = (460 * p2 - 891 * a - 261 * b) / 1403;
		const blueAdapted = (460 * p2 - 220 * a - 6300 * b) / 1403;
		const linearRgb = matrixMultiply(
			[
				inverseChromaticAdaptation(redAdapted),
				inverseChromaticAdaptation(greenAdapted),
				inverseChromaticAdaptation(blueAdapted),
			],
			LINRGB_FROM_SCALED_DISCOUNT,
		);
		if (linearRgb.some((channel) => channel < 0)) return 0;
		const fnj =
			Y_FROM_LINRGB[0] * linearRgb[0] +
			Y_FROM_LINRGB[1] * linearRgb[1] +
			Y_FROM_LINRGB[2] * linearRgb[2];
		if (fnj <= 0) return 0;
		if (
			iteration === 4 ||
			Math.abs(fnj - y) < 2e-3
		) {
			if (linearRgb.some((channel) => channel > 100.01)) return 0;
			return argbFromLinearRgb100(linearRgb);
		}
		j -= ((fnj - y) * j) / (2 * fnj);
	}
	return 0;
}

function yFromLstar(lstar: number): number {
	const fy = (lstar + 16) / 116;
	const cube = fy * fy * fy;
	return cube > 216 / 24389
		? cube * 100
		: ((116 * fy - 16) / (24389 / 27)) * 100;
}

function argbFromLstar(lstar: number): number {
	const gray = Math.round(gammaCompress(yFromLstar(lstar) / 100) * 255);
	return (0xff000000 | (gray << 16) | (gray << 8) | gray) >>> 0;
}

function argbFromLinearRgb100(linearRgb: Vector): number {
	const channels = linearRgb.map((value) =>
		Math.round(gammaCompress(Math.min(100, Math.max(0, value)) / 100) * 255),
	);
	return (
		(0xff000000 |
			(channels[0]! << 16) |
			(channels[1]! << 8) |
			channels[2]!) >>>
		0
	);
}

function gammaCompress(linear: number): number {
	return linear <= 0.0031308
		? linear * 12.92
		: 1.055 * linear ** (1 / 2.4) - 0.055;
}

/** Solves HCT coordinates with the Material Color Utilities gamut algorithm. */
export function solveHct(
	hueDegrees: number,
	chroma: number,
	lstar: number,
): { argb: number; chroma: number } {
	// Fast path: achromatic or endpoint tones need no CAM16 gamut solving.
	if (chroma < 1e-4) {
		return { argb: argbFromLstar(lstar), chroma: 0 };
	}
	if (lstar < 1e-4) {
		return { argb: 0xff000000, chroma: 0 };
	}
	if (lstar > 99.9999) {
		return { argb: 0xffffffff, chroma: 0 };
	}
	const sanitizedHue = ((hueDegrees % 360) + 360) % 360;
	const hueRadians = (sanitizedHue / 180) * Math.PI;
	const y = yFromLstar(lstar);
	const exactAnswer = findResultByJ(hueRadians, chroma, y);
	if (exactAnswer !== 0) return { argb: exactAnswer, chroma };
	const argb = argbFromLinearRgb100(bisectToLimit(y, hueRadians));
	const red = linearizeByte((argb >> 16) & 255);
	const green = linearizeByte((argb >> 8) & 255);
	const blue = linearizeByte(argb & 255);
	return {
		argb,
		chroma: Math.min(chroma, forwardCam16Linear(red, green, blue)[1]),
	};
}

export function solveHctToArgb(
	hueDegrees: number,
	chroma: number,
	lstar: number,
): number {
	return solveHct(hueDegrees, chroma, lstar).argb;
}
