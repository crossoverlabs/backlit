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
import type { BarListChart as BarListChartNode, RecordRow } from '@backlit/contract'
import { BarList } from '@backlit/shadcn-design-system/charts'

import { useBacklit } from '../context.ts'
import {
  chartColorOf,
  chartLinkOf,
  formatAxisValue,
  quantityOf,
  valueFormatterOf,
} from './helpers.ts'

/**
 * Connects a `bar-list` chart node ([[0164]]) to the `BarList` of the design
 * system ([[0190]]). It draws nothing itself. The label field gives the name
 * of each bar as text, the value field gives its value and formats it, and
 * the options of the node are the props of the same name.
 *
 * A row with a `$color` draws its bar in that series colour token. A value
 * that is no quantity draws as zero, with no bar. When the node has
 * targets each row is a button, and a click navigates to the target of its
 * row. A chart with no rows draws the empty state.
 */
export function BarListChart({ node }: { node: BarListChartNode }): React.ReactElement {
  const { locale, timeZone: contextZone, navigate } = useBacklit()
  const { label, value } = node.fields
  const timeZone = contextZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone

  const bars = useMemo(
    () =>
      node.data.map((row, index) => ({
        key: String(index),
        name: formatAxisValue(label, row[label.name], locale, timeZone, 'tick'),
        value: quantityOf(row[value.name]) ?? 0,
        row,
        ...chartColorOf(row.$color),
      })),
    [node.data, label, value, locale, timeZone]
  )

  const valueFormatter = useMemo(
    () =>
      valueFormatterOf(
        value,
        node.data.map((row) => row[value.name]),
        locale
      ),
    [node.data, value, locale]
  )

  if (bars.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
  }

  return (
    <BarList<{ row: RecordRow }>
      {...node.options}
      aria-label={label.label || value.label || 'Bar list'}
      data={bars}
      role="group"
      valueFormatter={valueFormatter}
      {...(node.targets !== undefined && {
        onValueChange: (bar) => {
          const to = chartLinkOf(node.targets, bar.row)
          if (to !== undefined) {
            navigate(to)
          }
        },
      })}
    />
  )
}
