/*
 * This type is adapted from Type-Fest 5.8.0.
 * See license-type-fest in this package.
 */

/** Tests if a type is `any`. */
export type IsAny<Value> = 0 extends 1 & Value ? true : false
