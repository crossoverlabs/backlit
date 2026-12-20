/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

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
import type { FIELD_NAME, FIELD_VALUE, NODE_FOR, VALUE_FOR } from '../symbols.ts'

/**
 * Flatten intersections so IDE hover previews show one object type.
 */
type Prettify<T> = { [K in keyof T]: T[K] } & {}

/**
 * A block requests a role and can supply a fallback. The builder uses the
 * fallback if the field kind lacks a remapper for the requested role. Building
 * the node fails if neither role has a remapper.
 *
 * @example
 * ```ts
 * const options: FieldNodeOptions = { role: 'detail', fallbackRole: 'summary' }
 * ```
 */
export type FieldNodeOptions = {
  /**
   * Requested field role.
   */
  role: FieldRole

  /**
   * Alternative role the block can render if the requested role lacks a
   * remapper.
   */
  fallbackRole?: FieldRole | undefined
}

/**
 * A block calls `NODE_FOR` to build the field node and `VALUE_FOR` to read each
 * record. The field name uses a symbol to avoid collisions with node
 * properties. `FieldBuilderContract<string>` accepts any field name.
 *
 * `Value` describes the normalized value sent to the client. Builders declare
 * this type without assigning a runtime value. Omitting it defaults to
 * `unknown`.
 */
export interface FieldBuilderContract<
  Name extends string,
  Value = unknown,
  /**
   * `Row` is contravariant. A builder with `Row = unknown` can read any record.
   * Use `Row = never` in a generic constraint that must accept builders for
   * every row type.
   */
  in Row = unknown,
> {
  /**
   * The record key for this field’s value.
   */
  readonly [FIELD_NAME]: Name

  /**
   * Type of the normalized field value. This member exists only for type
   * checking.
   */
  readonly [FIELD_VALUE]?: Value

  /**
   * Build the node with the selected role and variant. Throw `RuntimeException`
   * if neither the requested role nor its fallback has a remapper for this
   * field kind.
   */
  [NODE_FOR](options: FieldNodeOptions): Field

  /**
   * Build the value for one row using the node’s role. TypeScript checks that
   * the block’s row satisfies the field’s requirements.
   */
  [VALUE_FOR](record: Row, node: Field, report: ReportDefect): unknown
}

/**
 * Normalize a raw field value for the protocol. The renderer decides how to
 * display it for the selected role and variant.
 *
 * Use the registry to normalize nested fields. Each remapper decides whether
 * a missing key, `null` or `undefined` is valid for its field kind. For an
 * invalid value, return `report(reason)` so the caller can omit the key and
 * record the defect.
 *
 * The registry selects the remapper by role. A remapper can also read
 * `field.role` directly.
 *
 * @example
 * ```ts
 * const remapBoolean: FieldRemapper<'summary', 'boolean'> = (
 *   value,
 *   _field,
 *   _record,
 *   _registry,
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
  registry: FieldRemappers,
  report: ReportDefect
) => unknown

/**
 * Register a remapper for one role and field kind. The default variant applies
 * when the field leaves it unspecified. Kinds whose variant type is `never`
 * have no default variant.
 *
 * @example
 * ```ts
 * const entry: FieldRemapperEntry<'summary', 'boolean'> = {
 *   remap: (value, _field, _record, _registry, report) =>
 *     typeof value === 'boolean' ? value : report('expected a boolean'),
 *   defaultVariant: 'check',
 * }
 * ```
 */
export type FieldRemapperEntry<Role extends FieldRole, Kind extends GetFieldKindsForRole<Role>> = {
  /**
   * Normalize the raw field value for this role.
   */
  remap: FieldRemapper<Role, Kind>
} & ([GetFieldVariantsFor<Role, Kind>] extends [never]
  ? { defaultVariant?: never }
  : { defaultVariant: GetFieldVariantsFor<Role, Kind> })

/**
 * `remappers.get` returns the remapper and any default variant without
 * retaining the specific role and kind in the type.
 *
 * TypeScript checks method parameters bivariantly. Declaring `remap` as a
 * method lets the registry store a `FieldRemapperEntry` whose implementation
 * accepts a narrower field type.
 */
export type RegisteredFieldRemapperEntry = {
  /**
   * Normalize the raw field value for this role.
   */
  remap(
    value: unknown,
    field: Field,
    record: Record<string, unknown>,
    registry: FieldRemappers,
    report: ReportDefect
  ): unknown

  /**
   * Default variant used when the field omits one.
   */
  defaultVariant?: string | undefined
}

/**
 * Require a remapper for every field kind the role supports, including kinds
 * whose variant type is `never`.
 *
 * @example
 * ```ts
 * type SummaryRemappers = FieldRemapperMap<'summary'>
 * // {
 * //   boolean: FieldRemapperEntry<'summary', 'boolean'>
 * //   text: FieldRemapperEntry<'summary', 'text'>
 * //   number: FieldRemapperEntry<'summary', 'number'>
 * // }
 * ```
 */
export type FieldRemapperMap<Role extends FieldRole> = Prettify<{
  [Kind in GetFieldKindsForRole<Role>]: FieldRemapperEntry<Role, Kind>
}>

/**
 * Create an optional variant setting for each role that supports this field
 * kind and has variants. The SDK sends only the variant for the selected role.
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
       * Tone applied to badges and indicators.
       */
      tone?: Tone
    }
>

/** The per-record options returned by a `configure` callback on a text field. */
export type TextFieldRecordOptions = {
  /**
   * Tone override for this record.
   */
  tone?: Tone | undefined
}

/** A callback that computes per-record options for a text field from each row. */
export type TextFieldConfigureCallback<Row = unknown> = (row: Row) => TextFieldRecordOptions

/**
 * A registered number format, or `undefined` for a plain number.
 */
export type NumberFieldFormat = NumberFormat | undefined

/**
 * Look up the options for `Format` in the protocol’s `NumberFormats` map. Use
 * plain number options when the format is `undefined`.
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
 * Combine labels, formatting options and role variants for a number field. The
 * format determines which formatting options are available, while variants
 * stay independent so custom formats and custom variants compose freely.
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
           * Number format, such as `integer`, `percent` or `currency`.
           */
          format?: Format
        } & NumberOptionsFor<Format> &
          GetFieldRoleOptionsFor<'number'>
      >
    : never

/**
 * Static options accepted by `configure` on a number field. The format is fixed
 * when the field is created, so `configure` updates only the label, formatting
 * options for that format, and role variants.
 */
export type NumberFieldConfigureOptions<Format extends NumberFieldFormat = NumberFieldFormat> =
  Format extends unknown
    ? Prettify<FieldLabelOptions & NumberOptionsFor<Format> & GetFieldRoleOptionsFor<'number'>>
    : never

/**
 * Per-record overrides returned by `configure`. The field fixes the format, so
 * callbacks can override only its options. Returning `undefined` for an option
 * leaves it unchanged.
 */
export type NumberFieldRecordOptions<Format extends NumberFieldFormat = NumberFieldFormat> =
  Format extends unknown
    ? {
        [Option in keyof NumberOptionsFor<Format>]?: NumberOptionsFor<Format>[Option] | undefined
      }
    : never

/**
 * Compute options for a single row using the field’s format.
 */
export type NumberFieldConfigureCallback<
  Row = unknown,
  Format extends NumberFieldFormat = NumberFieldFormat,
> = (row: Row) => NumberFieldRecordOptions<Format>
