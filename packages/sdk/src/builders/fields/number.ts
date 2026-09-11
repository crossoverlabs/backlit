/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  CurrencyFormatValue,
  FieldRole,
  NumberDecimals,
  NumberDisplayVariant,
  NumberField,
  NumberFormat,
  NumberFormats,
  ProgressFormatValue,
} from '@backlit/contract'
import type { Prettify } from '@poppinss/types'

import type { LinkTarget } from '../link_target.ts'
import { completeFieldLink } from './field_link.ts'
import type { ConditionBuilder } from '../condition.ts'
import type { RequestContext } from '../../request_context.ts'
import { remappers } from '../../field_remappers/main.ts'
import type {
  FieldBuilderContract,
  Linkable,
  Nodeable,
  ReportDefect,
  ConditionableOptions,
} from '../../types.ts'
import { FIELD_NAME, FIELD_ROW, FIELD_VALUE, TO_NODE, VALUE_FOR } from '../../symbols.ts'

/** The options every number field accepts, whatever its format. */
type NumberFieldCommonOptions<Row> = ConditionableOptions<
  Partial<
    Omit<
      Extract<NumberField, { format?: undefined }>,
      'kind' | 'name' | 'link' | 'displayVariant' | 'format' | 'decimals'
    >
  > & {
    link?: LinkTarget<Linkable, Row>
    displayVariant?: NumberDisplayVariant
  }
>

/** Every option any format declares, `format` itself aside: `currency`, `max`, and what extensions add. */
type FormatOptionKeys = Exclude<
  { [Format in NumberFormat]: keyof NumberFormats[Format] }[NumberFormat],
  'format'
>

/**
 * The options of one format, with every other format's options forbidden.
 * The `never` members are what make a code on a progress field fail at
 * build: the options object is inferred generically, which skips the
 * excess-property check, so exclusion has to be part of the type.
 */
type ExclusiveFormatOptions<Format extends NumberFormat> = NumberFormats[Format] & {
  [Key in Exclude<FormatOptionKeys, keyof NumberFormats[Format]>]?: never
}

/**
 * The format half of the options: one format with its own options flat
 * beside it ([[0166]]), or no format for a plain decimal number, which
 * takes `decimals` too ([[0167]]). The union is on `format`, so an option
 * is accepted only with its format.
 */
export type NumberFieldFormatOptions =
  | ({ format?: undefined; decimals?: NumberDecimals } & {
      [Key in Exclude<FormatOptionKeys, 'decimals'>]?: never
    })
  | { [Format in NumberFormat]: ExclusiveFormatOptions<Format> }[NumberFormat]

/**
 * The configuration accepted by a number field. A link is separate from
 * its display and is authored through the `linkTo` builder. The `format`
 * says what the number is ([[0166]]); the input control derives from it.
 * The built-in number field has no display variant; the option exists for
 * an extension that adds one.
 */
export type NumberFieldOptions<Row = unknown> = Prettify<
  NumberFieldCommonOptions<Row> & NumberFieldFormatOptions
>

/** The format an options object declares, or `undefined` when it declares none. */
export type ExtractNumberFormat<Options> = Options extends {
  format: infer Format extends NumberFormat
}
  ? Format
  : undefined

/**
 * What a per-record callback can return for one format: the format's own
 * options and nothing else ([[0132]]). `decimals` is how a value is shown,
 * static on the node, never per record ([[0167]]). A field with no format,
 * or with a format that has no per-record options, gives a callback
 * nothing to return.
 */
export type NumberPerRecordOptions<Format> = Format extends NumberFormat
  ? Partial<Omit<ExclusiveFormatOptions<Format>, 'format' | 'decimals'>> & {
      decimals?: never
    }
  : { [Key in FormatOptionKeys]?: never }

/** The shape every per-record callback resolves to, before the format check. */
type ResolvedPerRecord = { currency?: string; max?: number }

/**
 * Builds a number field: a value shown as a number.
 *
 * The field is one encapsulated unit ([[0131]]): the same instance emits
 * its node through `TO_NODE` — the static configuration — and its value
 * per record through `VALUE_FOR`, which converts the raw value through
 * the remapper registry and resolves the format's per-record options
 * from the configured callbacks.
 *
 * `Format` is the format the field declares. It types what a per-record
 * callback can return, so a currency code on a progress field fails at
 * build rather than at resolve.
 */
export class NumberFieldBuilder<
  Name extends string = string,
  Row = unknown,
  Format extends NumberFormat | undefined = undefined,
>
  implements Nodeable<NumberField>, FieldBuilderContract<Name, number, Row>
{
  #name: Name
  #options: NumberFieldOptions<Row>

  /** The per-record configuration callbacks, in the order they were configured. */
  #perRecord: ((row: Row) => ResolvedPerRecord | undefined)[]

  declare readonly [FIELD_VALUE]?: number

  declare readonly [FIELD_ROW]?: (row: Row) => void

  constructor(
    name: Name,
    options: NumberFieldOptions<Row> = {},
    perRecord: ((row: Row) => ResolvedPerRecord | undefined)[] = []
  ) {
    this.#name = name
    this.#options = options
    this.#perRecord = perRecord
  }

  get [FIELD_NAME](): Name {
    return this.#name
  }

  revealWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ reveal: condition })
  }

  enableWhen<Scope>(condition: ConditionBuilder<Scope>) {
    return this.configure({ enable: condition })
  }

  /**
   * Returns a configured copy and leaves this field unchanged ([[0120]]).
   *
   * Configuration given as an object is static and travels on the node.
   * Configuration given as a callback is read per record with the record
   * the host block holds — the format's options, never the format, the
   * format being a stable identifier — and what it returns travels with
   * each value ([[0132]]); the callback returns undefined to leave that
   * record untouched.
   */
  configure<R = Row, const Options extends NumberFieldOptions<R> = NumberFieldOptions<R>>(
    options: Options
  ): NumberFieldBuilder<
    Name,
    R,
    Options extends { format: NumberFormat } ? ExtractNumberFormat<Options> : Format
  >
  configure<R = Row>(
    perRecord: (row: R) => NumberPerRecordOptions<Format> | undefined
  ): NumberFieldBuilder<Name, R, Format>
  configure(
    options: NumberFieldOptions<Row> | ((row: Row) => ResolvedPerRecord | undefined)
  ): NumberFieldBuilder<Name, Row, NumberFormat | undefined> {
    if (typeof options === 'function') {
      return new NumberFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord, options])
    }

    return new NumberFieldBuilder(
      this.#name,
      { ...this.#options, ...options } as NumberFieldOptions<Row>,
      [...this.#perRecord]
    )
  }

  /** Returns an independent copy with the same configuration. */
  clone(): NumberFieldBuilder<Name, Row, Format> {
    return new NumberFieldBuilder(this.#name, { ...this.#options }, [...this.#perRecord])
  }

  [TO_NODE](ctx?: RequestContext) {
    const { label, link, displayVariant, reveal, enable, ...options } = this.#options

    return {
      kind: 'number',
      name: this.#name,
      ...options,
      label: label ?? '',
      ...(link !== undefined && { link: link[TO_NODE]() }),
      ...(displayVariant !== undefined && { displayVariant }),
      ...(reveal !== undefined && { reveal: reveal[TO_NODE](ctx as RequestContext) }),
      ...(enable !== undefined && { enable: enable[TO_NODE](ctx as RequestContext) }),
    } as NumberField
  }

  /**
   * Builds the value for one record: the raw value converted through the
   * remapper registry, assembled with the format options the configured
   * callbacks resolved ([[0131]], [[0132]]). A currency code or a progress
   * total resolved per record rides beside the number; a static one stays
   * on the node and the value stays a plain number. An option for a format
   * the field does not declare is a defect. A field link wraps the
   * complete value after these steps.
   */
  [VALUE_FOR](
    row: Row,
    node: NumberField,
    report: ReportDefect,
    options: { role?: FieldRole } = {}
  ): unknown {
    const record = row as Record<string, unknown>

    if (!Object.hasOwn(record, this.#name)) {
      return report('the field is missing from the record')
    }

    const converted = remappers.remapField(
      node,
      record,
      record[this.#name],
      options.role ?? 'display',
      'display',
      report
    )

    if (converted === undefined || converted === null) {
      return converted as null | undefined
    }

    const amount = converted as number
    const format = this.#options.format

    let currency: string | undefined
    let max: number | undefined
    for (const perRecord of this.#perRecord) {
      const resolved = perRecord(row)
      if (resolved === undefined) {
        continue
      }

      if (resolved.currency !== undefined) {
        if (format !== 'currency') {
          return report(
            'a per-record currency code needs the currency format declared on the field'
          )
        }
        currency = resolved.currency
      }

      if (resolved.max !== undefined) {
        if (format !== 'progress') {
          return report('a per-record total needs the progress format declared on the field')
        }
        max = resolved.max
      }
    }

    if (currency !== undefined) {
      if (!/^[A-Z]{3}$/.test(currency)) {
        return report('expected an ISO 4217 currency code with three uppercase letters')
      }

      return completeFieldLink(
        this.#options.link,
        row,
        { value: amount, currency } satisfies CurrencyFormatValue,
        options.role
      )
    }

    if (max !== undefined) {
      if (typeof max !== 'number' || !Number.isFinite(max) || max < 0) {
        return report('expected a finite total of zero or more')
      }

      return completeFieldLink(
        this.#options.link,
        row,
        { value: amount, max } satisfies ProgressFormatValue,
        options.role
      )
    }

    return completeFieldLink(this.#options.link, row, amount, options.role)
  }
}
