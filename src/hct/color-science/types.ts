/**
 * Primitive geometric types shared by the color-science transforms.
 *
 * All values are plain numbers in the units expected by the calling code
 * (linear light for RGB, relative units for XYZ, and so on). The tuple shapes
 * are fixed so the compiler can verify indexing without widening to arrays.
 *
 * @module color-science/types
 */

/**
 * A fixed-size 3-by-3 matrix used by the color-space transforms.
 *
 * Rows are stored as tuples, so `matrix[row][column]` is statically typed.
 */
export type Matrix3x3 = [
	[number, number, number],
	[number, number, number],
	[number, number, number],
];

/** A three-channel RGB vector, typically in linear light. */
export type RGBTuple = [number, number, number];
