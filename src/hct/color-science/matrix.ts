/**
 * Color-space transformation matrices and 3-by-3 matrix arithmetic.
 *
 * The constants cover the sRGB/XYZ conversion and the CAM16 cone-response
 * transform used by both the forward and inverse appearance models.
 *
 * @module color-science/matrix
 */

import type { Matrix3x3, RGBTuple } from "./types";

/** Conversion factor from degrees to radians. */
export const DEG_TO_RAD = Math.PI / 180;

/**
 * Fixed row and column indexes used to build matrix products.
 *
 * A shared tuple avoids allocating a new `[0, 1, 2]` array for every output
 * row while preserving the literal tuple type required by {@link Matrix3x3}.
 */
const MATRIX_INDEXES = [0, 1, 2] as const;

/**
 * Transforms XYZ cone responses into CAM16 cone responses.
 *
 * This is the `M16` matrix from the CAM16 specification. It maps the CIE XYZ
 * tristimulus values into the three cone-like channels used by the appearance
 * model.
 */
export const M16_MATRIX: Matrix3x3 = [
	[0.401288, 0.650173, -0.051461],
	[-0.250268, 1.204414, 0.045854],
	[-0.002079, 0.048952, 0.953127],
];

/** Transforms CAM16 cone responses back into XYZ. */
export const M16_INVERSE_MATRIX: Matrix3x3 = [
	[1.86206786, -1.01125463, 0.14918677],
	[0.38752654, 0.62144744, -0.00897398],
	[-0.0158415, -0.03412294, 1.04996444],
];

/** Converts linear sRGB values to XYZ under the D65 white point. */
export const SRGB_TO_XYZ_MATRIX: Matrix3x3 = [
	[0.41233895, 0.35762064, 0.18051042],
	// The middle row is exactly the Rec. 709 luminance weights.
	[0.2126, 0.7152, 0.0722],
	[0.01932141, 0.11916382, 0.95034478],
];

/** Converts XYZ values under the D65 white point to linear sRGB. */
export const XYZ_TO_SRGB_MATRIX: Matrix3x3 = [
	[3.2413774792388685, -1.5376652402851851, -0.49885366846268053],
	[-0.9691452513005321, 1.8758853451067872, 0.04156585616912061],
	[0.05562093689691305, -0.20395524564742123, 1.0571799111220335],
];

/**
 * Multiplies a 3-by-3 matrix by a three-channel vector.
 *
 * @param matrix - Transformation matrix.
 * @param vector - Column vector to transform.
 * @returns The transformed three-channel vector.
 *
 * @example
 * ```ts
 * multiplyMatrixVector(SRGB_TO_XYZ_MATRIX, [1, 0, 0]); // linear red in XYZ
 * ```
 */
export const multiplyMatrixVector = (
	matrix: Matrix3x3,
	vector: RGBTuple,
): RGBTuple => {
	// Each output channel is the dot product of one matrix row and the input
	// vector.
	return [
		matrix[0][0] * vector[0] +
			matrix[0][1] * vector[1] +
			matrix[0][2] * vector[2],
		matrix[1][0] * vector[0] +
			matrix[1][1] * vector[1] +
			matrix[1][2] * vector[2],
		matrix[2][0] * vector[0] +
			matrix[2][1] * vector[1] +
			matrix[2][2] * vector[2],
	];
};

/**
 * Multiplies two 3-by-3 matrices.
 *
 * The result is `a · b`, so applying it to a vector is equivalent to applying
 * `b` first and `a` second.
 *
 * @param a - Left-hand matrix.
 * @param b - Right-hand matrix.
 * @returns The matrix product.
 */
export const multiplyMatrices = (a: Matrix3x3, b: Matrix3x3): Matrix3x3 => {
	// Compute one output row at a time to preserve the fixed tuple shape.
	return [
		MATRIX_INDEXES.map(
			(j) => a[0][0] * b[0][j] + a[0][1] * b[1][j] + a[0][2] * b[2][j],
		) as [number, number, number],
		MATRIX_INDEXES.map(
			(j) => a[1][0] * b[0][j] + a[1][1] * b[1][j] + a[1][2] * b[2][j],
		) as [number, number, number],
		MATRIX_INDEXES.map(
			(j) => a[2][0] * b[0][j] + a[2][1] * b[1][j] + a[2][2] * b[2][j],
		) as [number, number, number],
	];
};

/**
 * Precomputed linear sRGB-to-CAM16 cone transform for forward conversions.
 *
 * Combining the two matrices avoids applying them separately on every call to
 * the forward CAM16 transform.
 */
export const SRGB_TO_CONE_MATRIX = multiplyMatrices(
	M16_MATRIX,
	SRGB_TO_XYZ_MATRIX,
);
