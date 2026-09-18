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
import type { LineChart as LineChartNode } from '@backlit/contract'
import { LineChart as LineChartComponent } from '@backlit/shadcn-design-system/charts'

import { useBacklit } from '../context.ts'
import {
  categoriesOf,
  chartLinkOf,
  formatAxisValue,
  ROW_INDEX,
  seriesValuesOf,
  valueFormatterOf,
} from './helpers.ts'

/**
 * Connects a `line` chart node ([[0176]]) to the `LineChart` of the design
 * system ([[0190]]). It draws nothing itself. It changes the node into the
 * props of the component:
 *
 * - The x field gives `index`. Each x value becomes text through the field,
 *   because the component draws the index as it is.
 * - Each series field gives one category. The name of a category is the
 *   label of its field, because the component draws the name in the legend
 *   and in the tooltip.
 * - The first series field gives `valueFormatter`, so a currency series
 *   makes a currency axis.
 * - The options of the node are the props of the same name.
 * - A click on a point navigates to the target of its row.
 *
 * A series value that is no quantity is a gap in the line. A chart with no
 * rows draws the empty state.
 */
export function LineChart({ node }: { node: LineChartNode }): React.ReactElement {
  const { locale, timeZone: contextZone, navigate } = useBacklit()
  const { x, series } = node.fields
  const [first] = series
  const timeZone = contextZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
  const categories = useMemo(() => categoriesOf(series), [series])

  const data = useMemo(
    () =>
      node.data.map((row, index): Record<string, unknown> => ({
        ...seriesValuesOf(row, series, categories),
        [ROW_INDEX]: index,
        [x.name]: formatAxisValue(x, row[x.name], locale, timeZone, 'tick'),
      })),
    [node.data, x, series, categories, locale, timeZone]
  )

  const valueFormatter = useMemo(
    () =>
      first === undefined
        ? undefined
        : valueFormatterOf(
            first,
            node.data.map((row) => row[first.name]),
            locale
          ),
    [node.data, first, locale]
  )

  if (data.length === 0 || valueFormatter === undefined) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
  }

  return (
    <LineChartComponent
      {...node.options}
      categories={categories}
      data={data}
      index={x.name}
      valueFormatter={valueFormatter}
      {...(node.targets !== undefined && {
        onValueChange: (event) => {
          const row = event?.eventType === 'dot' ? node.data[Number(event[ROW_INDEX])] : undefined
          const to = row === undefined ? undefined : chartLinkOf(node.targets, row)
          if (to !== undefined) {
            navigate(to)
          }
        },
      })}
    />
  )
}
