/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { Fragment } from 'react'
import { cn } from '@backlit/shadcn-design-system'
import type {
  ItemListNode,
  ListDensity,
  ListEntry,
  ListItem,
  PaginationMember,
} from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { RowActions } from './table_actions.tsx'
import { TablePagination } from './table_pagination.tsx'
import { isEmptyValue } from '../primitives/helpers.ts'
import { FieldValue } from '../primitives/field_value.tsx'

/** The entries that have a value. */
function filled(entries: ListEntry[]): ListEntry[] {
  return entries.filter((entry) => !isEmptyValue(entry.value))
}

/**
 * Draws several entries on one line, each through its own kind, joined
 * with a middle dot ([[0159]]). An entry with no value is skipped, so the
 * dots only sit between values that show.
 */
function Line({
  entries,
  className,
}: {
  entries: ListEntry[]
  className: string
}): React.ReactElement | null {
  const present = filled(entries)
  if (present.length === 0) {
    return null
  }

  return (
    <div className={cn('flex min-w-0 items-baseline gap-x-1.5', className)}>
      {present.map((entry, index) => (
        // A field can sit on the line twice with two configurations, so its
        // name is not a key; the order is fixed per response.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <Fragment key={index}>
          {index > 0 && (
            <span aria-hidden="true" className="shrink-0 text-muted-foreground/70">
              ·
            </span>
          )}
          <span className="min-w-0 truncate">
            <FieldValue field={entry.field} role="display" value={entry.value} />
          </span>
        </Fragment>
      ))}
    </div>
  )
}

/**
 * Draws a stacked pair: the first entry as the value, the second under it,
 * smaller and muted ([[0159]]). The leading position stacks from the start
 * edge; the trailing position stacks from the end edge and sets tabular
 * figures so a column of amounts or times reads down its ones place.
 */
function Stack({
  entries,
  edge,
}: {
  entries: ListEntry[]
  edge: 'start' | 'end'
}): React.ReactElement | null {
  const [value, detail] = filled(entries)
  if (value === undefined) {
    return null
  }

  return (
    <div
      className={cn(
        'flex shrink-0 flex-col gap-0.5 leading-tight',
        edge === 'start' ? 'items-start' : 'items-end text-end tabular-nums'
      )}
    >
      <span className={cn(edge === 'end' && 'font-medium')}>
        <FieldValue field={value.field} role="display" value={value.value} />
      </span>
      {detail !== undefined && (
        <span className="text-xs text-muted-foreground">
          <FieldValue field={detail.field} role="display" value={detail.value} />
        </span>
      )}
    </div>
  )
}

/**
 * Draws list items through five positions on a row ([[0159]]). This is the
 * one body both list kinds render: an item list hands its items over as
 * they arrive, and a record list projects each row into an item first
 * ([[0161]]). Each value is drawn by looking up its field's kind, the same
 * as a table cell. The title is the item's link when it has one, drawn
 * through the host's link component; nothing else on the row navigates.
 * Actions sit at the end, the way they do on a table.
 *
 * It draws no surface. A panel is what bounds it, and the panel is where
 * its heading goes.
 */
export function ListItems({
  items,
  density,
  pagination,
}: {
  items: ListItem[]
  density?: ListDensity
  pagination?: PaginationMember
}): React.ReactElement {
  const { link: Link } = useBacklit()
  const compact = density === 'compact'

  // The list is one grid and each row a subgrid, so the leading, trailing
  // and actions columns share a width down the whole list and every title
  // starts at the same edge. A column exists only when some item fills it.
  const leading = items.some((item) => item.leading !== undefined)
  const trailing = items.some((item) => item.trailing !== undefined)
  const acting = items.some((item) => item.actions !== undefined && item.actions.length > 0)
  const columns = [
    leading && 'auto',
    'minmax(0, 1fr)',
    trailing && 'auto',
    acting && 'auto',
  ].filter((column): column is string => column !== false)

  return (
    /* The items and their pagination are one child of whatever holds them, so
       the rule above the pagination sits against the list. */
    <div className="flex flex-col">
      <ul className="bl-list grid text-sm" style={{ gridTemplateColumns: columns.join(' ') }}>
        {items.map((item, index) => {
          const to = item.click
          const args = (to?.args ?? []).map(String)

          return (
            <li
              className={cn(
                'bl-list-item col-span-full grid grid-cols-subgrid items-center gap-x-4 border-t border-border/60 first:border-t-0 hover:bg-muted/40',
                compact ? 'py-1.5' : 'py-2.5'
              )}
              // The items are fixed per response and carry no key of their own.
              // eslint-disable-next-line @eslint-react/no-array-index-key
              key={index}
            >
              {leading && (
                <div>
                  {item.leading !== undefined && <Stack entries={item.leading} edge="start" />}
                </div>
              )}

              <div className="flex min-w-0 flex-col gap-0.5">
                {to === undefined ? (
                  <Line
                    entries={item.title}
                    className="bl-list-title font-medium text-foreground"
                  />
                ) : (
                  <Link
                    resource={to.resource}
                    view={to.view}
                    {...(args.length > 0 && { args })}
                    {...(to.mode !== undefined && { mode: to.mode })}
                    {...(to.search !== undefined && { search: to.search })}
                    className="min-w-0 hover:underline"
                  >
                    <Line
                      entries={item.title}
                      className="bl-list-title font-medium text-foreground"
                    />
                  </Link>
                )}
                {!compact && item.description !== undefined && (
                  <Line
                    entries={item.description}
                    className="bl-list-description text-xs text-muted-foreground"
                  />
                )}
                {item.meta !== undefined && filled(item.meta).length > 0 && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {filled(item.meta).map((entry, at) => (
                      // eslint-disable-next-line @eslint-react/no-array-index-key
                      <span key={at}>
                        <FieldValue field={entry.field} role="display" value={entry.value} />
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {trailing && (
                <div className="flex justify-end">
                  {item.trailing !== undefined && <Stack entries={item.trailing} edge="end" />}
                </div>
              )}

              {acting && (
                <div className="flex justify-end">
                  {item.actions !== undefined && item.actions.length > 0 && (
                    <RowActions targets={item.actions} />
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {pagination !== undefined && (
        <TablePagination pagination={pagination} rowCount={items.length} />
      )}
    </div>
  )
}

/**
 * Renders an `item-list` node: items that each describe themselves
 * ([[0161]]). The node carries nothing the items do not, so the block
 * hands them to the shared body as they are.
 */
export function ItemListBlock({ node }: { node: ItemListNode }): React.ReactElement {
  if (node.data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No items.</p>
  }

  return (
    <ListItems
      items={node.data}
      {...(node.density !== undefined && { density: node.density })}
      {...(node.pagination !== undefined && { pagination: node.pagination })}
    />
  )
}
