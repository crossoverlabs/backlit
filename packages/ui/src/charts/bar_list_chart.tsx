/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useMemo } from 'react'
import { barX, defineChart, text } from '@tanstack/charts'
import { Chart } from '@tanstack/charts/react'
import { tooltip } from '@tanstack/charts/tooltip'
import { scaleBand } from '@tanstack/charts/scales/band'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import type {
  BarListChart,
  Field,
  LinkTargetValue,
  NumberField,
  RecordRow,
  SearchParams,
} from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { isCurrencyFormatValue, numberOf } from '../utils.ts'
import { isEmptyValue } from '../primitives/helpers.ts'
import { formatOptionsOf } from '../primitives/number_display.tsx'

/** The address a bar leads to, or nothing for a plain bar. */
type BarLink = {
  resource: string
  view: string
  args?: string[]
  mode?: 'page' | 'modal' | 'drawer'
  search?: SearchParams
}

/** One bar: its label as text, the first value as a quantity, and the row it came from. */
type Bar = {
  label: string
  quantity: number
  row: RecordRow
}

/** The height of one bar's band, in pixels, with its padding. */
const BAND = 28

/**
 * Reads the first value as a quantity. A number field's wire value is a
 * number, or a number beside its per-record currency or total ([[0132]],
 * [[0166]]). Anything else is no quantity, and the bar draws empty.
 */
function quantityOf(value: unknown): number | undefined {
  const amount = numberOf(value)
  const number = typeof amount === 'number' ? amount : Number(amount)
  return isEmptyValue(amount) || !Number.isFinite(number) ? undefined : number
}

/**
 * The text a label draws as: an enum's option label, or the value as it is.
 * An axis tick is a string, so the label field's display reduces to one here.
 */
function labelOf(field: Field, value: unknown): string {
  if (field.kind === 'enum') {
    const option = field.options.find((candidate) => candidate.value === value)
    if (option !== undefined) {
      return option.label
    }
  }

  return value === null || value === undefined ? '' : String(value)
}

/**
 * Formats one value through its number field, as the number primitive would,
 * for the text at the end of a bar and the rows of the tooltip.
 */
function formatValue(field: NumberField, value: unknown, locale: string | undefined): string {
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
 * Reads where a bar leads: its `$click` value merged with the registry
 * member it references ([[0129]]).
 */
function barLinkOf(node: BarListChart, row: RecordRow): BarLink | undefined {
  const click = row.$click as ({ target: number } & LinkTargetValue) | undefined
  if (click === undefined || node.targets === undefined) {
    return undefined
  }

  const address = node.targets[click.target]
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

/**
 * Draws a `bar-list` chart ([[0164]], [[0172]], [[0173]]): one horizontal bar
 * per row, its length the first value's share of `max`, or of the largest row
 * when the node carries no `max`. The label draws on the axis, the first
 * value at the end of its bar, and every value in the tooltip, each through
 * its field. A bar that leads somewhere navigates on click. The bars take
 * the first colour of the chart family, which the theme sets in CSS.
 *
 * The widget around it names it and bounds it.
 */
export function BarListChart({ node }: { node: BarListChart }): React.ReactElement {
  const { locale, navigate } = useBacklit()
  const { label, values } = node.fields
  const [first] = values

  const bars = useMemo<Bar[]>(
    () =>
      first === undefined
        ? []
        : node.data.map((row) => ({
            label: labelOf(label, row[label.name]),
            quantity: quantityOf(row[first.name]) ?? 0,
            row,
          })),
    [node.data, label, first]
  )

  const definition = useMemo(() => {
    const max = node.max ?? Math.max(...bars.map((bar) => bar.quantity), 0)
    const format = (bar: Bar) =>
      first === undefined ? '' : formatValue(first, bar.row[first.name], locale)

    return defineChart({
      marks: [
        barX(bars, { x: 'quantity', y: 'label', key: 'label', radius: 3 }),
        text(bars, {
          x: 'quantity',
          y: 'label',
          text: format,
          anchor: 'start',
          dx: 8,
          fontSize: 12,
        }),
      ],
      scales: {
        // A configured scale keeps its domain, so the fill reads against
        // `max` and leaves room at the end of the longest bar for its value.
        x: { scale: scaleLinear().domain([0, max > 0 ? max * 1.3 : 1]), axis: false },
        y: {
          scale: () => scaleBand().padding(0.3),
          axis: { line: false, ticks: { size: 0, padding: 8 } },
        },
      },
      margin: { top: 0, right: 0, bottom: 0 },
      focus: 'nearest-y',
      tooltip: {
        use: tooltip,
        content: (points) => {
          const [point] = points
          if (point === undefined) {
            return { rows: [] }
          }
          return {
            title: point.datum.label,
            rows: values.map((field) => ({
              label: field.label || field.name,
              value: formatValue(field, point.datum.row[field.name], locale),
            })),
          }
        },
      },
    })
  }, [bars, first, values, node.max, locale])

  if (bars.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
  }

  return (
    <div data-slot="bar-list">
      <Chart
        definition={definition}
        height={bars.length * BAND}
        ariaLabel={label.label || 'Bar list'}
        className="text-foreground"
        onSelect={(point) => {
          const to = point === null ? undefined : barLinkOf(node, point.datum.row)
          if (to !== undefined) {
            navigate(to)
          }
        }}
      />
    </div>
  )
}
