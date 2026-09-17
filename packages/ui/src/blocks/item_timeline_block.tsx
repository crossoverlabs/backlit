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
  ItemTimelineNode,
  ListDensity,
  ListEntry,
  PaginationMember,
  TimelineItem,
  Tone,
} from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { RowActions } from './table_actions.tsx'
import { TablePagination } from './table_pagination.tsx'
import { isEmptyValue } from '../primitives/helpers.ts'
import { FieldValue } from '../primitives/field_value.tsx'

/** The dot's color for each tone an enum option can carry. */
const TONE_DOT = {
  neutral: 'bg-muted-foreground',
  info: 'bg-info',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
} as const satisfies Record<Tone, string>

/** The entries that have a value. */
function filled(entries: ListEntry[]): ListEntry[] {
  return entries.filter((entry) => !isEmptyValue(entry.value))
}

/**
 * Draws several entries on one line, each through its own kind, joined
 * with a middle dot ([[0159]]). An entry with no value is skipped.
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
          <span className="min-w-0">
            <FieldValue field={entry.field} role="display" value={entry.value} />
          </span>
        </Fragment>
      ))}
    </div>
  )
}

/**
 * Draws the marker on the rail. An enum entry colors the dot by its
 * option's tone and names the row's kind for assistive technology. An item
 * without a marker, or with an empty one, draws a plain dot.
 */
function Marker({ entry }: { entry: ListEntry | undefined }): React.ReactElement {
  const option =
    entry !== undefined && entry.field.kind === 'enum' && !isEmptyValue(entry.value)
      ? entry.field.options.find((candidate) => candidate.value === entry.value)
      : undefined

  return (
    <span className="flex h-5 items-center">
      <span
        aria-hidden="true"
        className={cn(
          'block size-2.5 rounded-full ring-4 ring-background',
          TONE_DOT[option?.tone ?? 'neutral'],
          option === undefined && 'bg-border'
        )}
      />
      {option !== undefined && <span className="sr-only">{option.label}</span>}
    </span>
  )
}

/**
 * Draws timeline items on one rail through six positions. This is the one
 * body both timeline kinds render: an item timeline hands its items over as
 * they arrive, and a record timeline projects each row into an item first
 * ([[0162]]). Each value is drawn by looking up its field's kind. The title
 * is the item's link when it has one, drawn through the host's link
 * component. The time sits at the end of the header line. A body draws in
 * a card under the header. Actions sit at the end of the header, the way
 * they do on a list row.
 *
 * It draws no surface. A panel is what bounds it.
 */
export function TimelineItems({
  items,
  density,
  pagination,
}: {
  items: TimelineItem[]
  density?: ListDensity
  pagination?: PaginationMember
}): React.ReactElement {
  const { link: Link } = useBacklit()
  const compact = density === 'compact'

  return (
    /* The events and their pagination are one child of whatever holds them, so
       the rule above the pagination sits against the list. */
    <div className="flex flex-col">
      <ol className="text-sm">
        {items.map((item, index) => {
          const to = item.click
          const args = (to?.args ?? []).map(String)
          const time = filled(item.time)[0]
          const body = compact ? undefined : filled(item.body ?? [])[0]
          const last = index === items.length - 1

          return (
            <li
              className="relative flex gap-x-4 px-4"
              // The items are fixed per response and carry no key of their own.
              // eslint-disable-next-line @eslint-react/no-array-index-key
              key={index}
            >
              <div className="relative flex w-2.5 shrink-0 justify-center">
                {!last && (
                  <span aria-hidden="true" className="absolute top-5 bottom-0 w-px bg-border" />
                )}
                <div className={cn('relative', compact ? 'pt-1.5' : 'pt-2.5')}>
                  <Marker entry={filled(item.marker ?? [])[0]} />
                </div>
              </div>

              <div
                className={cn(
                  'flex min-w-0 flex-1 flex-col gap-0.5',
                  compact ? 'py-1.5' : 'py-2.5',
                  !last && 'pb-5'
                )}
              >
                <div className="flex min-w-0 items-start gap-x-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    {to === undefined ? (
                      <Line entries={item.title} className="font-medium text-foreground" />
                    ) : (
                      <Link
                        resource={to.resource}
                        view={to.view}
                        {...(args.length > 0 && { args })}
                        {...(to.mode !== undefined && { mode: to.mode })}
                        {...(to.search !== undefined && { search: to.search })}
                        className="min-w-0 hover:underline"
                      >
                        <Line entries={item.title} className="font-medium text-foreground" />
                      </Link>
                    )}
                    {!compact && item.description !== undefined && (
                      <Line entries={item.description} className="text-xs text-muted-foreground" />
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

                  {time !== undefined && (
                    <div className="shrink-0 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                      <FieldValue field={time.field} role="display" value={time.value} />
                    </div>
                  )}

                  {item.actions !== undefined && item.actions.length > 0 && (
                    <div className="-my-1.5 shrink-0">
                      <RowActions targets={item.actions} />
                    </div>
                  )}
                </div>

                {body !== undefined && (
                  <div className="mt-2 rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-sm whitespace-pre-line text-foreground">
                    <FieldValue field={body.field} role="display" value={body.value} />
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {pagination !== undefined && (
        <TablePagination pagination={pagination} rowCount={items.length} />
      )}
    </div>
  )
}

/**
 * Renders an `item-timeline` node: events that each describe themselves
 * ([[0162]]). The node carries nothing the items do not, so the block
 * hands them to the shared body as they are.
 */
export function ItemTimelineBlock({ node }: { node: ItemTimelineNode }): React.ReactElement {
  if (node.data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No events.</p>
  }

  return (
    <TimelineItems
      items={node.data}
      {...(node.density !== undefined && { density: node.density })}
      {...(node.pagination !== undefined && { pagination: node.pagination })}
    />
  )
}
