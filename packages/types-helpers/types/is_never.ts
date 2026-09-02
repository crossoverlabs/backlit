/*
 * This type is adapted from Type-Fest 5.8.0.
 * See license-type-fest in this package.
 */

/** Tests if a type is `never`. */
export type IsNever<Value> = [Value] extends [never] ? true : false
