/**
 * sRGB gamut boundary and hue-plane solvers.
 *
 * @module internal/core/hct/gamut
 */

import { linearizeChannel } from "../channels";
import { cam16HueFromLinear, forwardCam16Linear } from "./cam16";
import type { Triple, Vertex } from "./types";

const TWO_PI = 2 * Math.PI;

function normalizeRadians(angle: number): number {
	return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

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

function encodedChannelValue(linear: number): number {
	const clamped = Math.min(1, Math.max(0, linear));
	const encoded =
		clamped <= 0.0031308
			? clamped * 12.92
			: 1.055 * clamped ** (1 / 2.4) - 0.055;
	return encoded * 255;
}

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
export function solveGamutBoundary(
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
