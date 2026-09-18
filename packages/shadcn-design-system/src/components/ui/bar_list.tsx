import { useMemo } from 'react'

import { defaultValueFormatter } from '../../lib/chart_utils.ts'
import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

/**
 * One bar. `key` identifies the bar when two bars have the same name. With
 * `href` the name is a link.
 */
type Bar<T> = T & {
  key?: string
  href?: string
  name: string
  value: number
}

type BarListProps<T> = Omit<React.ComponentProps<'div'>, 'children'> & {
  data: Bar<T>[]
  /** Changes a value into the text at the end of a row. */
  valueFormatter?: (value: number) => string
  sortOrder?: 'ascending' | 'descending' | 'none'
  /** Makes each row a button, and gives the bar of the row that is clicked. */
  onValueChange?: (payload: Bar<T>) => void
  /** Marks the list as stale while newer data loads. */
  pending?: boolean
}

/** The smallest width of a bar with a value, in percent, so that it stays visible. */
const MIN_WIDTH = 2

/**
 * Draws a ranked list: one row for each item, with a bar whose width is the
 * share of the item in the largest value, the name on the bar, and the value
 * at the end of the row. It follows the `BarList` of Tremor: the same prop
 * names, types, and defaults. It draws with elements and does not use
 * Recharts.
 *
 * The bars have the first chart colour of the theme. A value of zero has no
 * bar.
 *
 * With `onValueChange` each row is a button, and the name is text, because a
 * link in a button is not valid. The handler receives the bar with its
 * `href`.
 */
function BarList<T = unknown>({
  data,
  valueFormatter = defaultValueFormatter,
  sortOrder = 'descending',
  onValueChange,
  pending = false,
  className,
  ...props
}: BarListProps<T>) {
  const bars = useMemo(() => {
    if (sortOrder === 'none') {
      return data
    }

    return [...data].sort((a, b) =>
      sortOrder === 'ascending' ? a.value - b.value : b.value - a.value
    )
  }, [data, sortOrder])

  const maxValue = useMemo(() => Math.max(...bars.map((bar) => bar.value), 0), [bars])
  const variantClasses = getVariantClasses('cn-bar-list', {})
  const classes = cn(
    'flex flex-col gap-1.5 text-sm transition-opacity duration-200 data-pending:pointer-events-none data-pending:opacity-60 data-pending:delay-200 motion-reduce:duration-0',
    className,
    variantClasses
  )
  const rowClasses = 'group flex w-full items-center justify-between gap-4 rounded-sm text-left'

  return (
    <div
      data-slot="bar-list"
      data-pending={pending ? '' : undefined}
      aria-busy={pending}
      className={classes}
      {...props}
    >
      {bars.map((bar) => {
        const width =
          bar.value <= 0 || maxValue === 0 ? 0 : Math.max((bar.value / maxValue) * 100, MIN_WIDTH)

        const content = (
          <>
            <span className="relative flex h-8 min-w-0 flex-1 items-center">
              <span
                data-slot="bar-list-bar"
                className={cn(
                  'absolute inset-y-0 left-0 rounded-sm bg-chart-bar',
                  onValueChange !== undefined && 'group-hover:bg-chart-bar-hover'
                )}
                style={{ width: `${width}%` }}
              />
              {bar.href !== undefined && onValueChange === undefined ? (
                <a
                  href={bar.href}
                  className="relative truncate rounded-sm px-2 text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {bar.name}
                </a>
              ) : (
                <span className="relative truncate px-2 text-foreground">{bar.name}</span>
              )}
            </span>
            <span className="shrink-0 text-foreground tabular-nums">
              {valueFormatter(bar.value)}
            </span>
          </>
        )

        if (onValueChange === undefined) {
          return (
            <div data-slot="bar-list-row" className={rowClasses} key={bar.key ?? bar.name}>
              {content}
            </div>
          )
        }

        return (
          <button
            type="button"
            data-slot="bar-list-row"
            className={cn(
              rowClasses,
              'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring'
            )}
            key={bar.key ?? bar.name}
            onClick={() => onValueChange(bar)}
          >
            {content}
          </button>
        )
      })}
    </div>
  )
}

export type { Bar, BarListProps }
export { BarList }
