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
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@backlit/design-system'
import type { Field, FieldRole, TableNode } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import { FieldValue } from '../primitives/field_value.tsx'
import type { NavigateFunction, TableRowData } from '../types.ts'

/** Builds a complete navigation target from one table row. */
function navigationTarget(
  target: TableNode['rowClick'],
  record: TableRowData
): Parameters<NavigateFunction>[0] | undefined {
  if (target === undefined) {
    return undefined
  }

  const args: string[] = []
  for (const key of target.argsKeys) {
    if (!Object.hasOwn(record, key)) {
      return undefined
    }

    const value = record[key]
    if (value === null || value === undefined || value === '') {
      return undefined
    }

    args.push(String(value))
  }

  return {
    resource: target.resource,
    view: target.view,
    ...(args.length > 0 && { args }),
  }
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
    return node.fields.map((field) => ({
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
  }, [node.fields, node.roles])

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
  const table = useTableModel(node)
  const rows = table.getRowModel().rows
  const columnCount = node.fields.length

  // Numeric columns align right so a column of figures reads down its ones place.
  // Keyed by field name, which is the TanStack column id set in `useTableModel`.
  const alignEnd = new Set(
    node.fields.filter((field) => field.kind === 'number').map((field) => field.name)
  )

  return (
    <Table>
      <TableHeader className="bg-transparent">
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow className="hover:bg-transparent" key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead
                className={alignEnd.has(header.column.id) ? 'text-end' : ''}
                key={header.id}
              >
                {header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {rows.length ? (
          rows.map((row) => {
            const target = navigationTarget(node.rowClick, row.original)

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
                    className={alignEnd.has(cell.column.id) ? 'text-end' : ''}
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
      </TableBody>

      {node.footer?.length ? (
        <TableFooter>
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
        </TableFooter>
      ) : null}
    </Table>
  )
}
