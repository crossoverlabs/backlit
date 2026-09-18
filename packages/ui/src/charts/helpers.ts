/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type {
  ChartColor,
  DateField,
  Field,
  LinkTargetValue,
  NumberField,
  RecordRow,
  TargetDefinition,
} from '@backlit/contract'

import { isCurrencyFormatValue, numberOf } from '../utils.ts'
import { isEmptyValue } from '../primitives/helpers.ts'
import { formatOptionsOf } from '../primitives/number_display.tsx'
import type { NavigateFunction } from '../types.ts'

/**
 * The key under which a chart row holds the index of the node row that it
 * came from. A click event of a chart component gives the chart row, and the
 * index finds the node row with its target.
 */
export const ROW_INDEX = '$row'

/**
 * Reads the `$color` of a chart row as the `color` prop of a chart component.
 * The value is the number of a series colour token, from 1 to 10. Any other
 * value gives no prop, and the component draws its default colour.
 */
export function chartColorOf(value: unknown): { color?: ChartColor } {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10
    ? { color: value as ChartColor }
    : {}
}

/**
 * Gives the category name of each number field, in order. A chart component
 * draws the name of a category in its legend and in its tooltip, so the name
 * is the label of the field. A field with no label, or with a label that a
 * field before it has, takes its field name, because two categories cannot
 * have one name.
 */
export function categoriesOf(fields: NumberField[]): string[] {
  const names: string[] = []
  for (const field of fields) {
    const label = field.label || field.name
    names.push(names.includes(label) ? field.name : label)
  }

  return names
}

/**
 * Reads a series value as a quantity. A number field's wire value is a
 * number, or a number beside its per-record currency or total ([[0132]],
 * [[0166]]). Anything else is no quantity, and the point is a gap.
 */
export function quantityOf(value: unknown): number | undefined {
  const amount = numberOf(value)
  const number = typeof amount === 'number' ? amount : Number(amount)
  return isEmptyValue(amount) || !Number.isFinite(number) ? undefined : number
}

/**
 * Reads the series values of one row for a chart component: the quantity of
 * each field under the name of its category. A value that is no quantity is
 * `null`, which the component draws as a gap.
 */
export function seriesValuesOf(
  row: RecordRow,
  fields: NumberField[],
  categories: string[]
): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  for (const [index, field] of fields.entries()) {
    values[categories[index] ?? field.name] = quantityOf(row[field.name]) ?? null
  }

  return values
}

/**
 * Formats one value through its number field, as the number primitive would,
 * for a tick, a tooltip row, or the text at the end of a bar.
 */
export function formatNumberValue(
  field: NumberField,
  value: unknown,
  locale: string | undefined
): string {
  const quantity = quantityOf(value)
  if (quantity === undefined) {
    return ''
  }

  const currency =
    field.format === 'currency'
      ? (field.currency ?? (isCurrencyFormatValue(value) ? value.currency : undefined))
      : undefined
  if (field.format === 'currency' && currency === undefined) {
    return String(quantity)
  }

  return new Intl.NumberFormat(locale, formatOptionsOf(field, currency)).format(quantity)
}

/**
 * Makes the `valueFormatter` of a chart component from a number field. The
 * component gives the formatter a plain number, so a currency that is in the
 * record and not in the field ([[0132]]) is lost. `values` are the wire
 * values of the field, and the first one that has a currency gives the
 * currency of every number. The values of one chart have one currency.
 */
export function valueFormatterOf(
  field: NumberField,
  values: unknown[],
  locale: string | undefined
): (value: number) => string {
  const sample = values.find((value) => isCurrencyFormatValue(value))

  return (value) =>
    formatNumberValue(field, isCurrencyFormatValue(sample) ? { ...sample, value } : value, locale)
}

/**
 * Formats a date field's wire value for an axis ([[0158]]). A tick is short,
 * the day and the month, or the wall clock for a time. A title is the medium
 * date, with the time for a datetime. A `day` and a `time` carry no zone and
 * format as UTC, so the wall clock they name comes back unchanged.
 */
export function formatDateValue(
  field: DateField,
  value: unknown,
  locale: string | undefined,
  timeZone: string,
  style: 'tick' | 'title'
): string {
  if (typeof value !== 'string' || value === '') {
    return ''
  }

  const precision = field.precision ?? 'datetime'
  const instant =
    precision === 'day'
      ? new Date(`${value}T00:00:00.000Z`)
      : precision === 'time'
        ? new Date(`1970-01-01T${value}:00.000Z`)
        : new Date(value)
  if (Number.isNaN(instant.getTime())) {
    return ''
  }

  const zone = precision === 'datetime' ? (field.timeZone ?? timeZone) : 'UTC'
  const options: Intl.DateTimeFormatOptions =
    precision === 'time'
      ? { hour: 'numeric', minute: '2-digit', timeZone: zone }
      : style === 'tick'
        ? { month: 'short', day: 'numeric', timeZone: zone }
        : precision === 'datetime'
          ? { dateStyle: 'medium', timeStyle: 'short', timeZone: zone }
          : { dateStyle: 'medium', timeZone: zone }

  return new Intl.DateTimeFormat(locale, options).format(instant)
}

/**
 * The text an axis value draws as: a date through its field, an enum's
 * option label, or the value as it is. An axis tick is a string, so the
 * field's display reduces to one here.
 */
export function formatAxisValue(
  field: Field,
  value: unknown,
  locale: string | undefined,
  timeZone: string,
  style: 'tick' | 'title'
): string {
  if (field.kind === 'date') {
    return formatDateValue(field, value, locale, timeZone, style)
  }

  if (field.kind === 'enum') {
    const option = field.options.find((candidate) => candidate.value === value)
    if (option !== undefined) {
      return option.label
    }
  }

  return value === null || value === undefined ? '' : String(value)
}

/**
 * Reads where a row leads: its `$click` value merged with the registry
 * member it references ([[0129]]), or nothing for a plain row.
 */
export function chartLinkOf(
  targets: TargetDefinition[] | undefined,
  row: RecordRow
): Parameters<NavigateFunction>[0] | undefined {
  const click = row.$click as ({ target: number } & LinkTargetValue) | undefined
  if (click === undefined || targets === undefined) {
    return undefined
  }

  const address = targets[click.target]
  if (address === undefined || address.kind !== 'link') {
    return undefined
  }

  const args = (click.args ?? []).map(String)
  return {
    resource: address.resource,
    view: address.view,
    ...(args.length > 0 && { args }),
    ...(address.mode !== undefined && { mode: address.mode }),
    ...(click.search !== undefined && { search: click.search }),
  }
}
