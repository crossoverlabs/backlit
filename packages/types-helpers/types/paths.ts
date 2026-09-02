/*
 * This type is adapted from Type-Fest 5.8.0.
 * See license-type-fest in this package.
 */

import type { IsAny } from './is_any.ts'

type PathSegmentLimit = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10

/** Controls how `Paths` creates paths. */
export interface PathsOptions {
  /** The maximum number of segments in a path. */
  maxSegments?: PathSegmentLimit
  /** The text between two path segments. */
  separator?: string
}

type GetMaximumSegments<Options extends PathsOptions> = Options extends {
  maxSegments: infer Maximum extends PathSegmentLimit
}
  ? Maximum
  : 5

type GetSeparator<Options extends PathsOptions> = Options extends {
  separator: infer Separator extends string
}
  ? Separator
  : '.'

type ExtractTupleIndexes<Value extends readonly unknown[]> = Exclude<
  keyof Value,
  keyof (readonly unknown[])
>

type GetArrayPathsFor<
  Value extends readonly unknown[],
  Depth extends readonly unknown[],
  MaximumSegments extends PathSegmentLimit,
  Separator extends string,
> = number extends Value['length']
  ? | `${number}`
    | (GetPathsFor<
        Value[number],
        [...Depth, unknown],
        MaximumSegments,
        Separator
      > extends infer Child extends string
        ? `${number}${Separator}${Child}`
        : never)
  : {
      [Index in Extract<ExtractTupleIndexes<Value>, `${number}`>]:
        | Index
        | (GetPathsFor<
            Value[Index & keyof Value],
            [...Depth, unknown],
            MaximumSegments,
            Separator
          > extends infer Child extends string
            ? `${Index}${Separator}${Child}`
            : never)
    }[Extract<ExtractTupleIndexes<Value>, `${number}`>]

type GetObjectPathsFor<
  Value extends object,
  Depth extends readonly unknown[],
  MaximumSegments extends PathSegmentLimit,
  Separator extends string,
> = {
  [Key in Extract<keyof Value, string>]: Key extends `${string}${Separator}${string}`
    ? never
    : | Key
      | (GetPathsFor<
          Value[Key],
          [...Depth, unknown],
          MaximumSegments,
          Separator
        > extends infer Child extends string
          ? `${Key}${Separator}${Child}`
          : never)
}[Extract<keyof Value, string>]

type GetPathsFor<
  Value,
  Depth extends readonly unknown[],
  MaximumSegments extends PathSegmentLimit,
  Separator extends string,
> =
  IsAny<Value> extends true
    ? never
    : Depth['length'] extends MaximumSegments
      ? never
      : Value extends null | undefined
        ? never
        : Value extends readonly unknown[]
          ? GetArrayPathsFor<Value, Depth, MaximumSegments, Separator>
          : Value extends object
            ? GetObjectPathsFor<Value, Depth, MaximumSegments, Separator>
            : never

/** Gets all paths in an object or array. */
export type Paths<Value, Options extends PathsOptions = {}> =
  GetSeparator<Options> extends ''
    ? never
    : GetPathsFor<Value, [], GetMaximumSegments<Options>, GetSeparator<Options>>
