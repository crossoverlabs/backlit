/*
 * This type is adapted from Type-Fest 5.8.0.
 * See license-type-fest in this package.
 */

/** Gets the element type of an array or tuple. */
export type ArrayElement<Value> = Value extends readonly unknown[] ? Value[number] : never
