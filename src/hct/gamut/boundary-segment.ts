/**
 * Gamut boundary polygon construction and hue interval search.
 *
 * @module gamut/boundary-segment
 */

import { cam16HueFromLinear } from "../color-science/cam16";
import type { RGBTuple } from "../color-science/types";

/**
 * Luminance weights for linear-light sRGB.
 *
 * Multiplying a linear RGB point by these weights yields its relative
 * luminance `Y`, which is the quantity held constant when slicing the gamut.
 */
const Y_WEIGHTS: RGBTuple = [0.2126, 0.7152, 0.0722];

/** Full turn in radians, cached to avoid recomputing it in hot loops. */
const TWO_PI = 2 * Math.PI;

/** A linear-light sRGB point paired with its CAM16 hue in radians. */
export type HueVertex = {
	/** Linear-light RGB coordinates inside the sRGB cube. */
	rgb: RGBTuple;
	/** CAM16 hue of the point, in radians in `[0, 2π)`. */
	hue: number;
};

/**
 * Finds intersections between a fixed-luminance plane and sRGB cube edges.
 *
 * The sRGB gamut is the unit cube in linear RGB space. A plane of constant
 * luminance `Y = wR·R + wG·G + wB·B` cuts that cube in a polygon whose corners
 * lie on the cube's edges. Each edge is defined by fixing two channels to `0`
 * or `1`; the third channel is then solved from the luminance equation.
 *
 * Intersections whose solved channel falls outside `[0, 1]` do not lie on the
 * actual cube edge and are discarded.
 *
 * @param targetY - Relative luminance defining the slicing plane.
 * @returns The polygon vertices, each annotated with its CAM16 hue.
 */
export const getLuminancePlaneVertices = (targetY: number): HueVertex[] => {
	const vertices: HueVertex[] = [];

	// Iterate over the three possible "free" axes. The other two axes are
	// pinned to the corners of the unit square, producing four edges per axis.
	for (let axis = 0; axis < 3; axis++) {
		const firstAxis = axis === 0 ? 1 : axis === 1 ? 2 : 0;
		const secondAxis = axis === 0 ? 2 : axis === 1 ? 0 : 1;

		for (let index = 0; index < 4; index++) {
			// Decode `index` into the four corner combinations (0/0, 0/1, 1/0, 1/1).
			const first = index < 2 ? 0 : 1;
			const second = index % 2;

			// Solve the plane equation for the remaining channel.
			const rgb: RGBTuple = [0, 0, 0];
			rgb[firstAxis] = first;
			rgb[secondAxis] = second;
			rgb[axis] =
				(targetY -
					first * Y_WEIGHTS[firstAxis]! -
					second * Y_WEIGHTS[secondAxis]!) /
				Y_WEIGHTS[axis]!;

			// Reject edge intersections outside the linear sRGB cube.
			if (rgb[axis]! < 0 || rgb[axis]! > 1) continue;

			// Annotate the vertex with its hue so boundary segments can be
			// searched in angular order.
			vertices.push({
				rgb,
				hue: (cam16HueFromLinear(rgb[0], rgb[1], rgb[2]) * Math.PI) / 180,
			});
		}
	}

	return vertices;
};

/**
 * Normalizes an angle difference to the interval `[0, 2π)`.
 *
 * @param angle - Angle in radians, possibly negative or larger than one turn.
 * @returns The equivalent angle in `[0, 2π)`.
 */
const normalizeRadians = (angle: number): number =>
	((angle % TWO_PI) + TWO_PI) % TWO_PI;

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
 * Finds the boundary segment that contains the requested CAM16 hue.
 *
 * The vertices produced for a luminance plane are not sorted by hue, so the
 * function performs a single linear scan that maintains a cyclic interval
 * bracketing the target hue. The `uncut` flag seeds the interval with the
 * second vertex and then keeps whichever endpoint the target lies before.
 *
 * @param vertices - Polygon vertices annotated with CAM16 hues.
 * @param targetHue - Target hue in radians.
 * @returns The two vertices that bracket `targetHue`.
 */
export const findBoundarySegment = (
	vertices: HueVertex[],
	targetHue: number,
): [HueVertex, HueVertex] => {
	// Start with a degenerate interval at the first vertex.
	let left = vertices[0]!;
	let right = left;
	let leftHue = left.hue;
	let rightHue = right.hue;
	let uncut = true;

	// Narrow the cyclic set of vertices while preserving the target hue
	// interval. The first candidate always expands the degenerate interval.
	for (const midpoint of vertices.slice(1)) {
		if (uncut || isBetweenOnHueCircle(leftHue, midpoint.hue, rightHue)) {
			uncut = false;

			if (isBetweenOnHueCircle(leftHue, targetHue, midpoint.hue)) {
				// The target lies between the current left edge and this vertex,
				// so the vertex becomes the new right bound.
				right = midpoint;
				rightHue = midpoint.hue;
			} else {
				// Otherwise the vertex lies before the target, moving the left
				// bound forward.
				left = midpoint;
				leftHue = midpoint.hue;
			}
		}
	}

	return [left, right];
};
