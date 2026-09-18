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
import type { CategoryBarChart as CategoryBarChartNode } from '@backlit/contract'
import { CategoryBar } from '@backlit/shadcn-design-system/charts'

import { useBacklit } from '../context.ts'
import { categoriesOf, quantityOf, valueFormatterOf } from './helpers.ts'

/**
 * Connects a `category-bar` chart node to the `CategoryBar` of the design
 * system ([[0190]]). It draws nothing itself. Each value field gives one
 * segment: its value from the record, and its label as the name of the
 * category. The first value field formats every number, and the options of
 * the node are the props of the same name.
 *
 * A value that is no quantity draws as zero, with no segment. The legend is
 * always there, because a bar with no names cannot be read.
 */
export function CategoryBarChart({ node }: { node: CategoryBarChartNode }): React.ReactElement {
  const { locale } = useBacklit()
  const { values: valueFields } = node.fields
  const [first] = valueFields
  const categories = useMemo(() => categoriesOf(valueFields), [valueFields])
  const values = useMemo(
    () => valueFields.map((field) => quantityOf(node.data[field.name]) ?? 0),
    [valueFields, node.data]
  )

  const valueFormatter = useMemo(
    () =>
      first === undefined
        ? undefined
        : valueFormatterOf(
            first,
            valueFields.map((field) => node.data[field.name]),
            locale
          ),
    [valueFields, node.data, first, locale]
  )

  if (valueFormatter === undefined) {
    return <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
  }

  return (
    <CategoryBar
      {...node.options}
      categories={categories}
      valueFormatter={valueFormatter}
      values={values}
    />
  )
}
