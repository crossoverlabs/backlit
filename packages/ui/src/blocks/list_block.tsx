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
import { cn } from '@backlit/design-system'
import type {
  Field,
  LinkTargetValue,
  ListNode,
  ListRow,
  TargetDefinition,
  TargetMode,
} from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { TableRowActions } from './table_actions.tsx'
import { TablePagination } from './table_pagination.tsx'
import { isEmptyValue } from '../primitives/helpers.ts'
import { FieldValue } from '../primitives/field_value.tsx'

/** The address a row's title links to, or nothing for a plain row. */
type RowLink = { resource: string; view: string; args?: string[]; mode?: TargetMode }

/**
 * Reads where a row leads: its `$click` value merged with the registry
 * member it references ([[0129]]). The title draws it as a link through
 * the host's link component; the row itself takes no click.
 */
function rowLinkOf(targets: TargetDefinition[] | undefined, row: ListRow): RowLink | undefined {
  const click = row.$click as ({ target: number } & LinkTargetValue) | undefined
  if (click === undefined || targets === undefined) {
    return undefined
  }

  const address = targets[click.target]
  if (address === undefined || address.kind !== 'link') {
    return undefined
  }

  const args = ('args' in click && click.args !== undefined ? click.args : []).map(String)

  return {
    resource: address.resource,
    view: address.view,
    ...(args.length > 0 && { args }),
    ...(address.mode !== undefined && { mode: address.mode }),
  }
}

/** The fields that have a value on this row. */
function filled(fields: Field[], row: ListRow): Field[] {
  return fields.filter((field) => !isEmptyValue(row[field.name]))
}

/**
 * Draws several fields on one line, each through its own kind, joined with
 * a middle dot ([[0159]]). A field with no value on the row is skipped, so
 * the dots only sit between values that show.
 */
function Line({
  fields,
  row,
  className,
}: {
  fields: Field[]
  row: ListRow
  className: string
}): React.ReactElement | null {
  const present = filled(fields, row)
  if (present.length === 0) {
    return null
  }

  return (
    <div className={cn('flex min-w-0 items-baseline gap-x-1.5', className)}>
      {present.map((field, index) => (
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
            <FieldValue field={field} role="display" value={row[field.name]} />
          </span>
        </Fragment>
      ))}
    </div>
  )
}

/**
 * Draws a stacked pair: the first field as the value, the second under it,
 * smaller and muted ([[0159]]). The leading position stacks from the start
 * edge; the trailing position stacks from the end edge and sets tabular
 * figures so a column of amounts or times reads down its ones place.
 */
function Stack({
  fields,
  row,
  edge,
}: {
  fields: Field[]
  row: ListRow
  edge: 'start' | 'end'
}): React.ReactElement | null {
  const [value, detail] = filled(fields, row)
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
        <FieldValue field={value} role="display" value={row[value.name]} />
      </span>
      {detail !== undefined && (
        <span className="text-xs text-muted-foreground">
          <FieldValue field={detail} role="display" value={row[detail.name]} />
        </span>
      )}
    </div>
  )
}

/**
 * Renders a `list` node: records shown through five positions on a row
 * ([[0159]]). Each value is drawn by looking up its field's kind, the same
 * as a table cell. The title is the row's link when the row has one, drawn
 * through the host's link component; nothing else on the row navigates.
 * Row actions sit at the end, the way they do on a table.
 *
 * It draws no surface. A panel is what bounds it, and the panel is where
 * its heading goes.
 */
export function ListBlock({ node }: { node: ListNode }): React.ReactElement {
  const { link: Link } = useBacklit()
  const compact = node.density === 'compact'
  const { leading, title, description, meta, trailing } = node.fields

  if (node.data.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No records.</p>
  }

  // The list is one grid and each row a subgrid, so the leading, trailing
  // and actions columns share a width down the whole list and every title
  // starts at the same edge. A column exists only when some row fills it.
  const acting = node.data.some((row) => Array.isArray(row.$actions) && row.$actions.length > 0)
  const columns = [
    leading !== undefined && 'auto',
    'minmax(0, 1fr)',
    trailing !== undefined && 'auto',
    acting && 'auto',
  ].filter((column): column is string => column !== false)

  return (
    <>
      <ul className="grid text-sm" style={{ gridTemplateColumns: columns.join(' ') }}>
        {node.data.map((row, index) => {
          const to = rowLinkOf(node.targets, row)
          const actions = row.$actions

          return (
            <li
              className={cn(
                'col-span-full grid grid-cols-subgrid items-center gap-x-4 border-t border-border/60 px-4 first:border-t-0 hover:bg-muted/40',
                compact ? 'py-1.5' : 'py-2.5'
              )}
              // The rows are fixed per response and carry no key of their own.
              // eslint-disable-next-line @eslint-react/no-array-index-key
              key={index}
            >
              {leading !== undefined && (
                <div>
                  <Stack fields={leading} row={row} edge="start" />
                </div>
              )}

              <div className="flex min-w-0 flex-col gap-0.5">
                {to === undefined ? (
                  <Line fields={title} row={row} className="font-medium text-foreground" />
                ) : (
                  <Link
                    resource={to.resource}
                    view={to.view}
                    {...(to.args !== undefined && { args: to.args })}
                    {...(to.mode !== undefined && { mode: to.mode })}
                    className="min-w-0 hover:underline"
                  >
                    <Line fields={title} row={row} className="font-medium text-foreground" />
                  </Link>
                )}
                {!compact && description !== undefined && (
                  <Line fields={description} row={row} className="text-xs text-muted-foreground" />
                )}
                {meta !== undefined && filled(meta, row).length > 0 && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {filled(meta, row).map((field, at) => (
                      // eslint-disable-next-line @eslint-react/no-array-index-key
                      <span key={at}>
                        <FieldValue field={field} role="display" value={row[field.name]} />
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {trailing !== undefined && (
                <div className="flex justify-end">
                  <Stack fields={trailing} row={row} edge="end" />
                </div>
              )}

              {acting && (
                <div className="flex justify-end">
                  {actions !== undefined && actions.length > 0 && (
                    <TableRowActions row={row} targets={node.targets ?? []} values={actions} />
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {node.pagination !== undefined && (
        <TablePagination pagination={node.pagination} rowCount={node.data.length} />
      )}
    </>
  )
}
