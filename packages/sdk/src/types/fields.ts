/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'
import type {
  BooleanField,
  Conditioned,
  Field,
  FieldRole,
  GetFieldKindsForRole,
} from '@backlit/protocol'

import type { Nodeable, ReportDefect } from './common.ts'
import type { FieldRemappers } from '../field_remappers/main.ts'
import type { FIELD_NAME, FIELD_ROW, FIELD_VALUE, VALUE_FOR } from '../symbols.ts'

/**
 * A field builder. Every field is a builder without slots, so it converts to its
 * node directly, and it carries its own name at the type level. The name is on a
 * symbol so it cannot clash with anything on the field node.
 *
 * `Value` is the value the field puts on the wire once the remapper has run —
 * declared by each kind where the kind is written, never assigned, and read by
 * everything downstream: a lookup's pick claims it, a form's binding checks it,
 * a renderer's component types against it. A kind that leaves it off says
 * `unknown`, which claims nothing and is checked nowhere.
 *
 * `FieldBuilderContract<string>` is any field builder, whatever it is called.
 */
export interface FieldBuilderContract<
  Name extends string,
  Value = unknown,
  // Row is contravariant, so the two ends of it read differently: a
  // field whose Row is `unknown` reads any row, and a bound whose Row is
  // `never` accepts any field. Values default to the first; bounds that
  // must take every field write the second out.
  in Row = unknown,
> extends Nodeable<Field> {
  readonly [FIELD_NAME]: Name
  readonly [FIELD_VALUE]?: Value

  /**
   * The row this field reads — the record `VALUE_FOR` is called with at
   * emit, carried at the type level. Function-position so the check runs
   * the right way around: a field reading a subset of the row passes, a
   * field built for different rows is refused where field meets data.
   * Never assigned.
   */
  readonly [FIELD_ROW]?: (row: Row) => void

  /**
   * Builds the value for one record. Required on every field builder — a
   * consumer holding a field calls it without checking — while the wider
   * `Nodeable` keeps it optional for builders whose node is complete on its
   * own. The shapes are `never` for the reason they are on `Nodeable`: each
   * builder declares its own.
   */
  [VALUE_FOR](record: never, node: Field, report: ReportDefect, options?: never): unknown
}

/**
 * Turns whatever the adapter hands back into the shape the protocol expects for
 * a field kind. It never decides how a value looks — that is the renderer's job,
 * driven by the selected role and the field variant.
 *
 * A remapper is given the selected value, its field, the complete source
 * record, its parent `FieldRemappers`, and the defect reporter. It can use the
 * parent to remap nested fields. It also decides whether a missing key, `null`,
 * or `undefined` means "no data" or "something is wrong" for its field kind.
 *
 * When a value cannot be remapped, call `report` with the reason and return
 * what it gives back. The caller then leaves the key out and records where it
 * went wrong.
 *
 * The role is a type-level association. It is not passed to the remapper at
 * runtime because the role registry has already selected the function.
 *
 * @example
 * ```ts
 * const remapBoolean: FieldRemapper<'summary', 'boolean'> = (
 *   value,
 *   _field,
 *   _record,
 *   _parent,
 *   report
 * ) => {
 *   return typeof value === 'boolean' ? value : report('expected a boolean')
 * }
 * ```
 */
export type FieldRemapper<Role extends FieldRole, Kind extends GetFieldKindsForRole<Role>> = (
  value: unknown,
  field: Extract<Field, { kind: Kind }>,
  record: Record<string, unknown>,
  parent: FieldRemappers,
  report: ReportDefect
) => unknown

/**
 * Creates the complete field-kind remapper map for one role. Every field kind
 * supported by the role is required, including a kind whose variant is `never`.
 *
 * @example
 * ```ts
 * type SummaryRemappers = FieldRemapperMap<'summary'>
 * // {
 * //   boolean: FieldRemapper<'summary', 'boolean'>
 * // }
 * ```
 */
export type FieldRemapperMap<Role extends FieldRole> = Prettify<{
  [Kind in GetFieldKindsForRole<Role>]: FieldRemapper<Role, Kind>
}>

/**
 * Creates the union of complete built-in roles that can recover a missing
 * main-role remapper.
 *
 * @example
 * ```ts
 * type FallbackRole = FieldRemapperFallbackRole
 * // 'summary' | 'input'
 * ```
 */
export type FieldRemapperFallbackRole = 'summary' | 'input'

/** The configuration accepted by a boolean field. */
export type BooleanFieldOptions = Prettify<
  Partial<Omit<BooleanField, 'kind' | 'name' | 'link' | keyof Conditioned>>
>
