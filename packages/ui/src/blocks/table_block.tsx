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
import type { Field, TableNode } from '@backlit/contract'

import { FieldValue } from '../primitives/field_value.tsx'
import type { TableRowData } from '../types.ts'

/**
 * Resolves the display primitive for a field from the registry, falling back to
 * the registry's `fallback` (a plain renderer with a dev warning) when a kind
 * has none. The cell half of the block, exported so a custom table can reuse the
 * registry-backed cell without reimplementing resolution.
 */
export function FieldCell({ field, value }: { field: Field; value: unknown }): React.ReactElement {
  return <FieldValue field={field} parent={TableBlock} value={value} />
}

/**
 * Builds the TanStack instance for a `table` node: one column per field, each
 * cell delegating to `FieldCell`. The state half of the block, exported so a
 * host that only reskins the markup can drive it from the same model.
 */
export function useTableModel(node: TableNode): TableInstance<TableRowData> {
  const columns = useMemo<ColumnDef<TableRowData>[]>(() => {
    return node.meta.columns.map((field) => ({
      id: field.key,
      accessorKey: field.key,
      header: field.label,
      cell: (info) => <FieldCell field={field} value={info.getValue()} />,
    }))
  }, [node.meta.columns])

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
 * It draws no surface and has no title. A panel is what bounds it and where its
 * heading goes, so a table put in one is not boxed twice.
 *
 * A footer line puts its label across the columns before the earliest one it
 * carries a value under, which is worked out here from the columns it names. The
 * payload counts no columns and spans none.
 *
 * Each cell looks up how to render its value by the field's kind, so an
 * application can change how one kind of field looks everywhere at once. An
 * application replacing the table's markup entirely can import `useTableModel`
 * and `FieldCell` and keep both behaviours.
 */
export function TableBlock({ node }: { node: TableNode }): React.ReactElement {
  const table = useTableModel(node)
  const rows = table.getRowModel().rows
  const columnCount = node.meta.columns.length

  // Numeric columns align right so a column of figures reads down its ones place.
  // Keyed by field key, which is the TanStack column id set in `useTableModel`.
  const alignEnd = new Set(
    node.meta.columns.filter((field) => field.kind === 'number').map((field) => field.key)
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
          rows.map((row) => (
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell className={alignEnd.has(cell.column.id) ? 'text-end' : ''} key={cell.id}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))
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
            // The label occupies the columns before the earliest one this line
            // names, so a line naming only the last column spans everything in
            // front of it. Nothing on the wire counts columns.
            const named = node.meta.columns.filter((column) => column.key in row.values)
            const from = Math.min(...named.map((column) => node.meta.columns.indexOf(column)))

            return (
              <TableRow key={row.label}>
                <TableCell className="font-medium" colSpan={from}>
                  {row.label}
                </TableCell>
                {node.meta.columns.slice(from).map((column) => (
                  <TableCell
                    className={alignEnd.has(column.key) ? 'text-end font-medium' : 'font-medium'}
                    key={column.key}
                  >
                    {column.key in row.values ? (
                      <FieldCell field={column} value={row.values[column.key]} />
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
