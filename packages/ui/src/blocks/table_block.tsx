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
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type Table as TableInstance,
  useReactTable,
} from '@tanstack/react-table'

import {
  cn,
  Icon,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
  PendingRegion,
} from '@backlit/shadcn-design-system'
import type {
  Field,
  FieldRole,
  LinkTargetValue,
  TableNode,
  TableRow as TableRowNode,
} from '@backlit/contract'

import { useBacklit, useDialogIndex, usePending } from '../context.ts'
import { TableRowActions } from './table_actions.tsx'
import { TablePagination } from './table_pagination.tsx'
import { FieldValue } from '../primitives/field_value.tsx'
import { useSearchParams, useStateControl } from '../hooks.ts'
import { appliedSortOf, nextSortValue, setStateValue } from '../search_state.ts'
import type { AppliedSort, NavigateFunction, TableRowData } from '../types.ts'

/**
 * Builds a complete navigation target from one table row: the row's
 * `$click` value merged with the registry member it references
 * ([[0129]]). A row without a `$click` draws as a plain row.
 */
function navigationTarget(
  targets: TableNode['targets'],
  record: TableRowData
): Parameters<NavigateFunction>[0] | undefined {
  const click = record.$click as ({ target: number } & LinkTargetValue) | undefined
  if (click === undefined || targets === undefined) {
    return undefined
  }

  const address = targets[click.target]
  if (address === undefined || address.kind !== 'link') {
    return undefined
  }

  const args = ('args' in click ? click.args : []).map(String)

  return {
    resource: address.resource,
    view: address.view,
    ...(args.length > 0 && { args }),
    ...(address.mode !== undefined && { mode: address.mode }),
    ...(click.search !== undefined && { search: click.search }),
  }
}

/**
 * The header's sort control for one sortable column. The applied sort comes
 * off the URL ([[0141]]), the way filter controls read their values. A
 * click cycles ascending, descending, cleared ([[0142]]): a plain click
 * replaces the whole sort with this column's next step, a Shift-click
 * cycles the column inside the list. When two or more columns apply, each
 * sorted header shows its priority number.
 *
 * The write goes through the synchronizer, so the dependent state of the
 * boundary — the page — goes back to one in the same history entry.
 */
function SortableHeader({
  column,
  applied,
  label,
  alignEnd,
  onSort,
}: {
  column: string
  applied: AppliedSort[]
  label: React.ReactNode
  alignEnd: boolean
  onSort: (column: string, extend: boolean) => void
}): React.ReactElement {
  const at = applied.findIndex((sort) => sort.column === column)
  const current = at === -1 ? undefined : applied[at]

  const sortIcon =
    current === undefined
      ? 'sort'
      : current.direction === 'asc'
        ? 'sort-ascending'
        : 'sort-descending'

  return (
    <button
      type="button"
      className={cn(
        '-mx-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 hover:bg-muted hover:text-foreground',
        alignEnd && 'flex-row-reverse'
      )}
      aria-label={`Sort by ${typeof label === 'string' ? label : column}`}
      onClick={(event) => onSort(column, event.shiftKey)}
    >
      {label}
      <Icon
        name={sortIcon}
        className={cn('size-3.5', current === undefined && 'text-muted-foreground/70')}
      />
      {current !== undefined && applied.length >= 2 && (
        <span className="text-[10px] tabular-nums text-muted-foreground">{at + 1}</span>
      )}
    </button>
  )
}

/** Whether a row click started from a control with its own interaction. */
function startsFromControl(target: EventTarget | null, row: HTMLTableRowElement): boolean {
  return (
    target instanceof Element &&
    target !== row &&
    target.closest(
      'a, button, input, select, textarea, summary, [role="button"], [role="link"]'
    ) !== null
  )
}

/**
 * Resolves the primitive for a field's selected role, falling back to display
 * when that role has no component for the kind. The cell half of the block is
 * exported so a custom table can reuse the registry-backed cell without
 * reimplementing resolution.
 */
export function FieldCell({
  field,
  value,
  role = 'display',
}: {
  field: Field
  value: unknown
  role?: FieldRole
}): React.ReactElement {
  return <FieldValue field={field} role={role} value={value} />
}

/**
 * Builds the TanStack instance for a `table` node: one column per field, each
 * cell delegating to `FieldCell`. The state half of the block, exported so a
 * host that only reskins the markup can drive it from the same model.
 */
export function useTableModel(node: TableNode): TableInstance<TableRowData> {
  const columns = useMemo<ColumnDef<TableRowData>[]>(() => {
    const fields = node.fields.map<ColumnDef<TableRowData>>((field) => ({
      id: field.name,
      accessorKey: field.name,
      header: field.label,
      cell: (info) => (
        <FieldCell
          field={field}
          role={node.roles?.[field.name] ?? 'display'}
          value={info.getValue()}
        />
      ),
    }))

    // One trailing column carries the rows' targets ([[0129]]), and only
    // when some row carries any — a table without them stays unchanged.
    const acting = node.data.some((row) => Array.isArray(row.$actions) && row.$actions.length > 0)
    if (!acting) {
      return fields
    }

    return [
      ...fields,
      {
        id: '$actions',
        header: '',
        cell: (info) => {
          const values = info.row.original.$actions as TableRowNode['$actions']
          return values === undefined || values.length === 0 ? null : (
            <TableRowActions row={info.row.original} targets={node.targets ?? []} values={values} />
          )
        },
      },
    ]
  }, [node.fields, node.roles, node.targets, node.data])

  // TanStack Table returns instance methods the React Compiler cannot memoize;
  // opting this call out is the maintainers' recommended integration.
  // eslint-disable-next-line react-hooks/incompatible-library
  return useReactTable<TableRowData>({
    data: node.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })
}

/**
 * Renders a `table` node: `useTableModel` builds the model, and the design
 * system's table components draw it.
 *
 * How it is bounded is the panel's business — a table put in one is not boxed
 * twice, and its title lives there too.
 *
 * A footer row puts its label across the columns drawn before the earliest
 * field it carries a value under, which is worked out here from the fields it
 * names. The payload counts no columns and spans none.
 *
 * Each cell looks up how to render its value by the field's selected role and
 * kind. An application replacing the table's markup entirely can import
 * `useTableModel` and `FieldCell` and keep this behavior.
 */
export function TableBlock({ node }: { node: TableNode }): React.ReactElement {
  const { navigate } = useBacklit()
  const search = useSearchParams()
  const dialog = useDialogIndex()
  const pending = usePending()
  const synchronizer = useStateControl(node.sorting)
  const table = useTableModel(node)
  const rows = table.getRowModel().rows
  const columnCount = table.getAllColumns().length

  // Numeric columns align right so a column of figures reads down its ones place.
  // A date column aligns right also, because a date is a figure of fixed parts.
  // Keyed by field name, which is the TanStack column id set in `useTableModel`.
  const alignEnd = new Set(
    node.fields
      .filter((field) => field.kind === 'number' || field.kind === 'date')
      .map((field) => field.name)
  )

  // A date tells when the row happened and not what the row is, so its column
  // draws in the muted colour.
  const muted = new Set(
    node.fields.filter((field) => field.kind === 'date').map((field) => field.name)
  )

  // A header is sortable when the node's sorting member declares its column.
  // A declared column matching no field decorates nothing, the same stance
  // the filters take with an unknown field.
  const sortable = new Set(node.sorting?.columns ?? [])

  // The applied sort, read off the URL ([[0141]]) once for all headers.
  const applied =
    node.sorting === undefined
      ? []
      : appliedSortOf(
          search,
          node.sorting.keyword,
          node.sorting.zone,
          node.sorting.param,
          node.sorting.columns
        )

  const sort = (column: string, extend: boolean) => {
    if (node.sorting === undefined) {
      return
    }

    const next = nextSortValue(applied, column, extend)
    synchronizer.write(
      node.sorting,
      setStateValue(search, node.sorting.keyword, node.sorting.zone, node.sorting.param, next),
      dialog
    )
  }

  // `aria-sort` belongs on the column header cell, and on one column only
  // when the sort spans several — the primary column, per the ARIA spec.
  const ariaSortFor = (column: string): React.AriaAttributes['aria-sort'] =>
    applied[0]?.column === column
      ? applied[0].direction === 'asc'
        ? 'ascending'
        : 'descending'
      : undefined

  return (
    /* The table and its pagination are one child of whatever holds them, and
       the frame puts the pagination on the tray of the table, under the rows,
       rather than in the space a panel puts between its blocks. */
    <TableFrame>
      {/* The rows and the totals are stale while a new response loads
          ([[0186]]), so the body and the footer are each a pending region. The
          header holds the sort controls, and the pagination is a control, so
          they stay outside and stay usable. */}
      <Table>
        <TableHeader className="bg-transparent">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow className="hover:bg-transparent" key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead
                  className={alignEnd.has(header.column.id) ? 'text-end' : ''}
                  aria-sort={ariaSortFor(header.column.id)}
                  key={header.id}
                >
                  {header.isPlaceholder ? null : node.sorting !== undefined &&
                    sortable.has(header.column.id) ? (
                    <SortableHeader
                      column={header.column.id}
                      applied={applied}
                      label={flexRender(header.column.columnDef.header, header.getContext())}
                      alignEnd={alignEnd.has(header.column.id)}
                      onSort={sort}
                    />
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <PendingRegion pending={pending} render={<TableBody />}>
          {rows.length ? (
            rows.map((row) => {
              const target = navigationTarget(node.targets, row.original)

              return (
                <TableRow
                  className={
                    target === undefined
                      ? undefined
                      : 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset'
                  }
                  key={row.id}
                  {...(target === undefined
                    ? {}
                    : {
                        tabIndex: 0,
                        onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
                          if (
                            event.button !== 0 ||
                            event.metaKey ||
                            event.ctrlKey ||
                            event.shiftKey ||
                            event.altKey ||
                            startsFromControl(event.target, event.currentTarget)
                          ) {
                            return
                          }

                          navigate(target)
                        },
                        onKeyDown: (event: React.KeyboardEvent<HTMLTableRowElement>) => {
                          if (event.target !== event.currentTarget || event.key !== 'Enter') {
                            return
                          }

                          event.preventDefault()
                          navigate(target)
                        },
                      })}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      className={cn(
                        alignEnd.has(cell.column.id) && 'text-end',
                        muted.has(cell.column.id) && 'text-muted-foreground'
                      )}
                      key={cell.id}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              )
            })
          ) : (
            <TableRow>
              <TableCell className="h-24 text-center text-muted-foreground" colSpan={columnCount}>
                No records.
              </TableCell>
            </TableRow>
          )}
        </PendingRegion>

        {node.footer?.length ? (
          <PendingRegion pending={pending} render={<TableFooter />}>
            {node.footer.map((row) => {
              // The label occupies the columns drawn before the earliest field
              // this footer row names, so one naming only the last field spans
              // everything in front of it. Nothing on the wire counts columns.
              const named = node.fields.filter((field) => field.name in row.values)
              const from = Math.min(...named.map((field) => node.fields.indexOf(field)))

              return (
                <TableRow key={row.label}>
                  <TableCell className="font-medium" colSpan={from}>
                    {row.label}
                  </TableCell>
                  {node.fields.slice(from).map((field) => (
                    <TableCell
                      className={alignEnd.has(field.name) ? 'text-end font-medium' : 'font-medium'}
                      key={field.name}
                    >
                      {field.name in row.values ? (
                        <FieldCell
                          field={field}
                          role={node.roles?.[field.name] ?? 'display'}
                          value={row.values[field.name]}
                        />
                      ) : null}
                    </TableCell>
                  ))}
                </TableRow>
              )
            })}
          </PendingRegion>
        ) : null}
      </Table>

      {node.pagination !== undefined && (
        <TablePagination pagination={node.pagination} rowCount={node.data.length} />
      )}
    </TableFrame>
  )
}
