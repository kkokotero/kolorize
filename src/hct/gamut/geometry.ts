/**
 * Constant-luminance slicing of the sRGB gamut cube.
 *
 * @module gamut/geometry
 */

import { forwardCam16Linear } from "../color-science/cam16";
import type { RGBTuple } from "../color-science/types";
import {
	findBoundarySegment,
	getLuminancePlaneVertices,
} from "./boundary-segment";
import { refineToEncodedBoundary } from "./srgb-boundary";

/**
 * Finds the maximum in-gamut chroma at a fixed luminance and requested hue.
 *
 * The sRGB gamut is a cube in linear RGB space. Slicing that cube with a plane
 * of constant luminance produces a polygon; the requested hue corresponds to a
 * point on the polygon's outline. This function builds the polygon vertices,
 * finds the edge that brackets the hue, and refines the intersection to the
 * encoded byte boundary before measuring its chroma.
 *
 * @param hue - Hue angle in degrees.
 * @param targetY - Relative luminance defining the constant-luminance plane.
 * @param buffer - Scratch buffer that receives the boundary point in linear
 * RGB.
 * @returns The CAM16 chroma at the boundary, or `undefined` if the plane does
 * not intersect the cube in a usable polygon.
 *
 * @throws {Error} When fewer than two polygon vertices exist, which means the
 * requested tone cannot be represented in sRGB (for example, a luminance
 * above the white point).
 */
export const solveGamutBoundary = (
	hue: number,
	targetY: number,
	buffer: RGBTuple,
): number | undefined => {
	// Collect the intersections of the luminance plane with the cube edges.
	const vertices = getLuminancePlaneVertices(targetY);
	if (vertices.length < 2) {
		throw new Error(
			"Unable to find the sRGB gamut boundary at the target tone.",
		);
	}

	// Convert the hue to radians to match the vertex representation.
	const targetHue = (hue * Math.PI) / 180;

	// Locate the polygon edge that brackets the target hue, then refine it to
	// account for 8-bit output rounding.
	const segment = findBoundarySegment(vertices, targetHue);
	const boundary = refineToEncodedBoundary(segment, targetHue);

	// Publish the boundary point through the caller-provided buffer.
	buffer[0] = boundary[0];
	buffer[1] = boundary[1];
	buffer[2] = boundary[2];

	// The chroma coordinate is the second component returned by the forward
	// CAM16 transform for linear RGB.
	return forwardCam16Linear(boundary[0], boundary[1], boundary[2])[1];
};
