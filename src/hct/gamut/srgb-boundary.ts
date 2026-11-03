/**
 * Refinement of gamut boundary points to 8-bit sRGB rounding planes.
 *
 * @module gamut/srgb-boundary
 */

import { cam16HueFromLinear } from "../color-science/cam16";
import type { RGBTuple } from "../color-science/types";
import type { HueVertex } from "./boundary-segment";

/**
 * Converts an 8-bit encoded channel boundary into linear-light sRGB.
 *
 * This is the same transfer function used elsewhere in the color-science
 * package, but it is duplicated here to avoid a circular import and to keep
 * the boundary refinement self-contained.
 *
 * @param encoded - Encoded channel value in `[0, 255]`, possibly fractional.
 * @returns The corresponding linear-light value.
 */
const linearizeEncodedChannel = (encoded: number): number => {
	const normalized = encoded / 255;

	// sRGB uses a linear toe near black and a power curve for the rest.
	return normalized <= 0.04045
		? normalized / 12.92
		: ((normalized + 0.055) / 1.055) ** 2.4;
};

/**
 * Linear-light locations where rounding can change an encoded sRGB byte.
 *
 * Entry `i` is the linear value of encoded channel `i + 0.5`, which is the
 * exact threshold between byte `i` and byte `i + 1` after rounding.
 */
const SRGB_BYTE_BOUNDARIES = Float64Array.from({ length: 255 }, (_, index) =>
	linearizeEncodedChannel(index + 0.5),
);

/**
 * Returns the encoded channel value before rounding to an 8-bit integer.
 *
 * Inputs are clamped to the representable sRGB range so the transfer function
 * never receives an out-of-domain value.
 *
 * @param linear - Linear-light channel value.
 * @returns A fractional encoded value in `[0, 255]`.
 */
const encodedChannelValue = (linear: number): number => {
	const clamped = Math.min(1, Math.max(0, linear));

	// Inverse of the piecewise sRGB transfer function.
	const encoded =
		clamped <= 0.0031308
			? clamped * 12.92
			: 1.055 * clamped ** (1 / 2.4) - 0.055;

	return encoded * 255;
};

/**
 * Normalizes an angle difference to the interval `[0, 2π)`.
 *
 * @param angle - Angle in radians, possibly negative or larger than one turn.
 * @returns The equivalent angle in `[0, 2π)`.
 */
const normalizeRadians = (angle: number): number =>
	((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);

/**
 * Checks whether `b` lies between `a` and `c` while moving counterclockwise
 * around the hue circle.
 *
 * @param a - Start angle in radians.
 * @param b - Angle to test.
 * @param c - End angle in radians.
 * @returns `true` when `b` falls inside the forward arc from `a` to `c`.
 */
const isBetweenOnHueCircle = (a: number, b: number, c: number): boolean =>
	normalizeRadians(b - a) < normalizeRadians(c - a);

/**
 * Interpolates two linear RGB points at a specified coordinate on one axis.
 *
 * The proportion is computed from the source and target values on `axis`, then
 * applied identically to all three channels so the result stays on the line
 * segment joining the two points.
 *
 * @param source - Start point of the segment.
 * @param target - End point of the segment.
 * @param axis - Channel index used to compute the interpolation ratio.
 * @param coordinate - Desired value along `axis`.
 * @returns The interpolated RGB point.
 */
const setChannelCoordinate = (
	source: RGBTuple,
	target: RGBTuple,
	axis: number,
	coordinate: number,
): RGBTuple => {
	// The caller guarantees that the two axis values differ.
	const proportion =
		(coordinate - source[axis]!) / (target[axis]! - source[axis]!);

	return [
		source[0] + (target[0] - source[0]) * proportion,
		source[1] + (target[1] - source[1]) * proportion,
		source[2] + (target[2] - source[2]) * proportion,
	];
};

/**
 * Narrows a boundary segment to the encoded sRGB byte-rounding intervals.
 *
 * The gamut boundary is initially described by a straight edge in linear RGB
 * space. Rounding the final channels to bytes introduces small flat regions
 * near that edge, and this function locates the point on the edge whose hue
 * matches `targetHue` while accounting for those rounding boundaries.
 *
 * Each channel is refined independently using bisection between the encoded
 * byte planes that bound the segment. The midpoint is kept only when it still
 * brackets the target hue, so the result converges on the visible boundary.
 *
 * @param segment - Pair of hue vertices that bracket the requested hue.
 * @param targetHue - Target CAM16 hue in radians.
 * @returns The refined linear-light RGB point on the gamut boundary.
 */
export const refineToEncodedBoundary = (
	segment: [HueVertex, HueVertex],
	targetHue: number,
): RGBTuple => {
	const [left] = segment;
	let leftRgb = left.rgb;
	let rightRgb = segment[1].rgb;
	let leftHue = left.hue;

	// Refine each channel independently at the byte transitions crossed by the
	// edge. Channels that do not change along the segment need no refinement.
	for (let axis = 0; axis < 3; axis++) {
		if (leftRgb[axis] === rightRgb[axis]) continue;

		// Determine the byte planes on both ends, taking the direction of the
		// channel variation into account.
		let leftPlane: number;
		let rightPlane: number;
		if (leftRgb[axis]! < rightRgb[axis]!) {
			leftPlane = Math.floor(encodedChannelValue(leftRgb[axis]!) - 0.5);
			rightPlane = Math.ceil(encodedChannelValue(rightRgb[axis]!) - 0.5);
		} else {
			leftPlane = Math.ceil(encodedChannelValue(leftRgb[axis]!) - 0.5);
			rightPlane = Math.floor(encodedChannelValue(rightRgb[axis]!) - 0.5);
		}

		// Bisect the byte interval until only the adjacent planes remain. Eight
		// steps are enough to resolve a single byte transition even when the
		// segment spans the full gamut.
		for (let iteration = 0; iteration < 8; iteration++) {
			if (Math.abs(rightPlane - leftPlane) <= 1) break;

			const middlePlane = Math.floor((leftPlane + rightPlane) / 2);
			const coordinate = SRGB_BYTE_BOUNDARIES[middlePlane]!;
			const midpoint = setChannelCoordinate(
				leftRgb,
				rightRgb,
				axis,
				coordinate,
			);
			const midpointHue =
				(cam16HueFromLinear(midpoint[0], midpoint[1], midpoint[2]) * Math.PI) /
				180;

			// Keep the target hue bracketed as the linear channel interval
			// shrinks; move whichever endpoint lies on the far side.
			if (isBetweenOnHueCircle(leftHue, targetHue, midpointHue)) {
				rightRgb = midpoint;
				rightPlane = middlePlane;
			} else {
				leftRgb = midpoint;
				leftHue = midpointHue;
				leftPlane = middlePlane;
			}
		}
	}

	// The refined endpoints now sit within one byte of each other; return the
	// midpoint of the surviving interval for a smooth boundary value.
	return [
		(leftRgb[0] + rightRgb[0]) / 2,
		(leftRgb[1] + rightRgb[1]) / 2,
		(leftRgb[2] + rightRgb[2]) / 2,
	];
};
