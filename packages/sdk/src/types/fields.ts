/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Prettify } from '@poppinss/types'
import type {
  Field,
  FieldRole,
  GetFieldKindsForRole,
  GetFieldRolesForKind,
  GetFieldVariantsFor,
  NumberFormat,
  NumberFormats,
  NumberPlainOptions,
  Tone,
} from '@usebacklit/protocol'

import type { FieldLabelOptions, ReportDefect } from './common.ts'
import type { FieldRemappers } from '../field_remappers/main.ts'
import type { FIELD_NAME, FIELD_ROW, FIELD_VALUE, NODE_FOR, VALUE_FOR } from '../symbols.ts'

/**
 * The role that a block asks for when it emits a field. A block that can also
 * render a second role names it in `fallbackRole`. When the kind of the field
 * has no remapper in `role`, the field is emitted in `fallbackRole`. When it
 * has no remapper in either role, emitting the field throws.
 *
 * @example
 * ```ts
 * const options: FieldNodeOptions = { role: 'print', fallbackRole: 'summary' }
 * ```
 */
export type FieldNodeOptions = {
  /**
   * The role that the block asks for
   */
  role: FieldRole

  /**
   * The role that the block also renders, for a kind with no remapper in `role`
   */
  fallbackRole?: FieldRole | undefined
}

/**
 * A field builder. A block emits it with `NODE_FOR`, and gets the value of each
 * record with `VALUE_FOR`. It carries its own name at the type level. The name
 * is on a symbol so it cannot clash with anything on the field node.
 *
 * `Value` is the value the field puts on the wire once the remapper has run.
 * Each kind declares it where the kind is written, and never assigns it.
 * Nothing reads it yet. It is for the server code that reads the value of a
 * field by its type, such as a lookup or the binding of a form. A kind that
 * leaves it off says `unknown`, which claims nothing.
 *
 * `FieldBuilderContract<string>` is any field builder, whatever it is called.
 */
export interface FieldBuilderContract<
  Name extends string,
  Value = unknown,
  /**
   * Row is contravariant, so the two ends of it read differently: a field
   * whose Row is `unknown` reads any row, and a bound whose Row is `never`
   * accepts any field. Values default to the first; bounds that must take
   * every field write the second out.
   */
  in Row = unknown,
> {
  /**
   * The name of the field, so a resource can look the field up by it
   */
  readonly [FIELD_NAME]: Name

  /**
   * The value that the field sends, at the type level only
   */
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
   * Builds the node of the field in the role that the block asks for, or in
   * its fallback role. The node carries the role that was used, and its
   * variant. It throws `RuntimeException` when the kind of the field has a
   * remapper in neither role.
   */
  [NODE_FOR](options: FieldNodeOptions): Field

  /**
   * Builds the value for one record, in the role of `node`. The record is the
   * row that the field reads, so a block calls it with its own rows and no
   * cast, and a field built for other rows is refused at the call.
   */
  [VALUE_FOR](record: Row, node: Field, report: ReportDefect): unknown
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
 * runtime because the role registry has already selected the function. The
 * field carries the role too, as `field.role`.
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
 * What one field kind registers in one role: the remapper that normalizes its
 * value, and the variant that a field of the kind uses when its declaration
 * names no variant for the role. A kind whose variants are `never` in the role
 * has no default variant.
 *
 * @example
 * ```ts
 * const entry: FieldRemapperEntry<'summary', 'boolean'> = {
 *   remap: (value, _field, _record, _parent, report) =>
 *     typeof value === 'boolean' ? value : report('expected a boolean'),
 *   defaultVariant: 'check',
 * }
 * ```
 */
export type FieldRemapperEntry<Role extends FieldRole, Kind extends GetFieldKindsForRole<Role>> = {
  /**
   * Converts the raw value of the kind for the role
   */
  remap: FieldRemapper<Role, Kind>
} & ([GetFieldVariantsFor<Role, Kind>] extends [never]
  ? { defaultVariant?: never }
  : { defaultVariant: GetFieldVariantsFor<Role, Kind> })

/**
 * What one field kind registered in one role, as `remappers.get` returns it
 * for any role and kind: the remapper, and the default variant when the kind
 * has variants in the role. It is a registry entry with its role and its kind
 * erased.
 *
 * `remap` is a method, not a property. TypeScript checks the parameters of a
 * method bivariantly, so a typed `FieldRemapperEntry`, whose `remap` takes the
 * field of one kind, can be stored as this erased entry.
 */
export type RegisteredFieldRemapperEntry = {
  /**
   * Converts the raw value of the kind for the role
   */
  remap(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    parent: FieldRemappers,
    report: ReportDefect
  ): unknown

  /**
   * The variant of a field of the kind in the role, when the declaration
   * gives none
   */
  defaultVariant?: string | undefined
}

/**
 * Creates the complete field-kind remapper map for one role. Every field kind
 * supported by the role is required, including a kind whose variant is `never`.
 *
 * @example
 * ```ts
 * type SummaryRemappers = FieldRemapperMap<'summary'>
 * // {
 * //   boolean: FieldRemapperEntry<'summary', 'boolean'>
 * // }
 * ```
 */
export type FieldRemapperMap<Role extends FieldRole> = Prettify<{
  [Kind in GetFieldKindsForRole<Role>]: FieldRemapperEntry<Role, Kind>
}>

/**
 * Creates the optional variant options of one field kind, one for each role
 * that supports the kind. A role with a `never` variant creates no option.
 * The options are SDK only. The node carries the variant of its own role.
 *
 * @example
 * ```ts
 * type BooleanRoleOptions = GetFieldRoleOptionsFor<'boolean'>
 * // {
 * //   summaryVariant?: 'check' | 'badge'
 * //   detailVariant?: 'check' | 'badge'
 * //   inputVariant?: 'checkbox' | 'toggle'
 * // }
 * ```
 */
export type GetFieldRoleOptionsFor<Kind extends PropertyKey> = Prettify<{
  [
    Role in GetFieldRolesForKind<Kind> as [GetFieldVariantsFor<Role, Kind>] extends [never]
      ? never
      : `${Role}Variant`
  ]?: GetFieldVariantsFor<Role, Kind>
}>

/** The configuration accepted by a boolean field. */
export type BooleanFieldOptions = Prettify<FieldLabelOptions & GetFieldRoleOptionsFor<'boolean'>>

/** The configuration accepted by a text field. */
export type TextFieldOptions = Prettify<
  FieldLabelOptions &
    GetFieldRoleOptionsFor<'text'> & {
      /**
       * The tone of each value, sent only with `badge` and `indicator`
       */
      tone?: Tone
    }
>

/** The per-record options returned by a `configure` callback on a text field. */
export type TextFieldRecordOptions = {
  /**
   * The tone of the value of the record
   */
  tone?: Tone | undefined
}

/** A callback that computes per-record options for a text field from each row. */
export type TextFieldConfigureCallback<Row = unknown> = (row: Row) => TextFieldRecordOptions

/**
 * The format of a number field, as a builder of the SDK carries it at the
 * type level: a value of `NumberFormats`, or `undefined` for a plain number.
 */
export type NumberFieldFormat = NumberFormat | undefined

/**
 * The options of a number with the format `Format`, as `NumberFormats` of
 * `protocol` maps them, or the options of a plain number when `Format` is
 * `undefined`.
 *
 * @example
 * ```ts
 * type Money = NumberOptionsFor<'currency'>
 * // NumberCurrencyOptions
 * type Plain = NumberOptionsFor<undefined>
 * // NumberPlainOptions
 * ```
 */
export type NumberOptionsFor<Format extends NumberFieldFormat> = Format extends NumberFormat
  ? NumberFormats[Format]
  : NumberPlainOptions

/**
 * The formats with no short form. An identifier names a record, and its short
 * form no longer names it. A file size and a duration choose their own unit.
 */
type NumberFormatWithNoCompact = 'identifier' | 'fileSize' | 'duration'

/**
 * The variants that the option `Option` of a number field with the format
 * `Format` refuses. An `identifier` has no total to show a bar against, and
 * no range to pick from, so it refuses `bar` and `slider` in each role.
 * `identifier`, `fileSize` and `duration` have no short form, so
 * `summaryVariant` refuses `compact`.
 */
type NumberRefusedVariants<Format extends NumberFieldFormat, Option extends PropertyKey> =
  | (Format extends 'identifier' ? 'bar' | 'slider' : never)
  | (Option extends 'summaryVariant'
      ? Format extends NumberFormatWithNoCompact
        ? 'compact'
        : never
      : never)

/**
 * The variant option of each role of a number field with the format
 * `Format`, such as `summaryVariant`, `detailVariant` and the option of each
 * role that an app adds. An `identifier` has no total to show a bar against,
 * and no range to pick from, so it refuses `bar` and `slider` in each role.
 * `identifier`, `fileSize` and `duration` refuse the `compact` Summary role
 * variant. Each other format accepts each variant.
 *
 * @example
 * ```ts
 * const orderId: NumberVariantOptions<'identifier'> = { summaryVariant: 'plain' }
 * const sent: NumberVariantOptions<undefined> = { summaryVariant: 'bar' }
 * const visits: NumberVariantOptions<'integer'> = { summaryVariant: 'compact' }
 * ```
 */
export type NumberVariantOptions<Format extends NumberFieldFormat> = Format extends unknown
  ? {
      [Option in keyof GetFieldRoleOptionsFor<'number'>]?: Exclude<
        GetFieldRoleOptionsFor<'number'>[Option],
        NumberRefusedVariants<Format, Option> | undefined
      >
    }
  : never

/**
 * The configuration accepted by a number field: the label options, `format`,
 * the options of the format, and the variant options of the format. It has
 * one member for each format, and the member of a format has only the
 * options of that format. A variant does not change the options.
 *
 * @example
 * ```ts
 * const seats: NumberFieldOptions<'integer'> = { format: 'integer', max: 50 }
 * const price: NumberFieldOptions<'currency'> = { format: 'currency', currency: 'USD' }
 * const weight: NumberFieldOptions<'unit'> = { format: 'unit', unit: 'kilogram' }
 * const upload: NumberFieldOptions<'fileSize'> = { format: 'fileSize', inputUnit: 'gigabyte' }
 * const call: NumberFieldOptions<'duration'> = { format: 'duration', inputUnit: 'hour' }
 * ```
 */
export type NumberFieldOptions<Format extends NumberFieldFormat = NumberFieldFormat> =
  Format extends unknown
    ? Prettify<
        FieldLabelOptions & {
          /**
           * What the number is, such as `integer`, `percent` or `currency`
           */
          format?: Format
        } & NumberOptionsFor<Format> &
          NumberVariantOptions<Format>
      >
    : never

/**
 * The per-record options returned by a `configure` callback on a number
 * field with the format `Format`: the options of the format. `format` says
 * what the value is, so it is set only on the field. A callback can return
 * an option as `undefined` to leave it out for the record.
 */
export type NumberFieldRecordOptions<Format extends NumberFieldFormat = NumberFieldFormat> =
  Format extends unknown
    ? {
        [Option in keyof NumberOptionsFor<Format>]?: NumberOptionsFor<Format>[Option] | undefined
      }
    : never

/**
 * A callback that computes per-record options for a number field with the
 * format `Format` from each row.
 */
export type NumberFieldConfigureCallback<
  Row = unknown,
  Format extends NumberFieldFormat = NumberFieldFormat,
> = (row: Row) => NumberFieldRecordOptions<Format>
