/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { cn } from '@backlit/design-system'
import type { BarListWidget, LinkTargetValue, RecordRow, SearchParams } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { numberOf } from '../utils.ts'
import { isEmptyValue } from '../primitives/helpers.ts'
import { FieldValue } from '../primitives/field_value.tsx'

/** The address a bar's label links to, or nothing for a plain bar. */
type BarLink = {
  resource: string
  view: string
  args?: string[]
  mode?: 'page' | 'modal' | 'drawer'
  search?: SearchParams
}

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
 * Reads where a bar leads: its `$click` value merged with the registry
 * member it references ([[0129]]).
 */
function barLinkOf(node: BarListWidget, row: RecordRow): BarLink | undefined {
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
 * Renders a `bar-list` widget: one bar per row, its fill the first value's
 * share of `max`, or of the largest row when the node carries no `max`. The
 * label draws through its field, as text; the values draw through the
 * number primitive as columns at the end of the row, under a header row of
 * their labels. One blue tint for every bar: the label tells rows
 * apart. No axis, no tick, no tooltip. The label is the link when the row
 * leads somewhere.
 *
 * How it is bounded is its container's business, the same as a stat.
 */
export function BarListBlock({ node }: { node: BarListWidget }): React.ReactElement {
  const { link: Link } = useBacklit()
  const { label, values } = node.fields
  const [first] = values

  if (node.data.length === 0 || first === undefined) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No data.</p>
  }

  const quantities = node.data.map((row) => quantityOf(row[first.name]) ?? 0)
  const max = node.max ?? Math.max(...quantities, 0)
  const header = [label, ...values].some((field) => field.label !== '')

  return (
    <div className="flex flex-col gap-1 p-4 text-sm">
      {node.title !== undefined && (
        <span className="mb-1 font-medium text-sm text-muted-foreground">{node.title}</span>
      )}

      <div
        className="grid items-center gap-x-4 gap-y-1"
        style={{ gridTemplateColumns: `minmax(0, 1fr) repeat(${values.length}, auto)` }}
      >
        {header && (
          <>
            <span className="text-xs text-muted-foreground">{label.label}</span>
            {values.map((field) => (
              <span key={field.name} className="text-end text-xs text-muted-foreground">
                {field.label}
              </span>
            ))}
          </>
        )}

        {node.data.map((row, index) => {
          const to = barLinkOf(node, row)
          const share = max > 0 ? Math.min(quantities[index]! / max, 1) : 0
          const name = <FieldValue field={label} role="display" value={row[label.name]} />

          return (
            // The rows are fixed per response and carry no key of their own.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <div key={index} className="contents">
              <div className="relative flex h-7 min-w-0 items-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 rounded-sm bg-info/15 dark:bg-info/25"
                  style={{ width: `${share * 100}%` }}
                />
                <span className="relative min-w-0 truncate px-2">
                  {to === undefined ? (
                    name
                  ) : (
                    <Link
                      resource={to.resource}
                      view={to.view}
                      {...(to.args !== undefined && { args: to.args })}
                      {...(to.mode !== undefined && { mode: to.mode })}
                      {...(to.search !== undefined && { search: to.search })}
                      className="hover:underline"
                    >
                      {name}
                    </Link>
                  )}
                </span>
              </div>
              {values.map((field, at) => (
                <span
                  key={field.name}
                  className={cn(
                    'text-end whitespace-nowrap tabular-nums',
                    at === 0 ? 'text-foreground' : 'text-muted-foreground'
                  )}
                >
                  <FieldValue field={field} role="display" value={row[field.name]} />
                </span>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
