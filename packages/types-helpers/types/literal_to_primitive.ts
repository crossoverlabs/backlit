/*
 * This type is adapted from Type-Fest 5.8.0.
 * See license-type-fest in this package.
 */

/** Gets the primitive type for a literal type. */
export type LiteralToPrimitive<Value> = Value extends number
  ? number
  : Value extends bigint
    ? bigint
    : Value extends string
      ? string
      : Value extends boolean
        ? boolean
        : Value extends symbol
          ? symbol
          : Value extends null
            ? null
            : Value extends undefined
              ? undefined
              : never
