/*
 * This type is adapted from Type-Fest 5.8.0.
 * See license-type-fest in this package.
 */

/** Controls how `Get` reads a path. */
export interface GetOptions {
  /** The text between two path segments. */
  separator?: string
}

type GetSeparator<Options extends GetOptions> = Options extends {
  separator: infer Separator extends string
}
  ? Separator
  : '.'

type GetProperty<Value, Key extends string> = Value extends null | undefined
  ? undefined
  : Key extends keyof Value
    ? Value[Key]
    : Value extends readonly (infer Member)[]
      ? Key extends `${number}`
        ? Member | undefined
        : undefined
      : undefined

type GetAtPath<
  Value,
  Path extends string,
  Separator extends string,
> = Path extends `${infer Head}${Separator}${infer Tail}`
  ? GetAtPath<GetProperty<Value, Head>, Tail, Separator>
  : GetProperty<Value, Path>

/** Gets the value at an object or array path. */
export type Get<Value, Path extends string, Options extends GetOptions = {}> =
  GetSeparator<Options> extends '' ? never : GetAtPath<Value, Path, GetSeparator<Options>>
