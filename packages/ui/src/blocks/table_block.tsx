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
  Frame,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@backlit/design-system'
import type { Field, TableNode } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldPrimitiveComponent, TableRowData } from '../types.ts'

/**
 * Resolves the display primitive for a field from the registry, falling back to
 * the registry's `fallback` (a plain renderer with a dev warning) when a kind
 * has none. The cell half of the block, exported so a custom table can reuse the
 * registry-backed cell without reimplementing resolution.
 */
export function FieldCell({ field, value }: { field: Field; value: unknown }): React.ReactElement {
  const { primitives } = useBacklit()
  const Primitive = (primitives[`${field.kind}Display`] ??
    primitives.fallback) as FieldPrimitiveComponent
  return <Primitive field={field} value={value} parent={TableBlock} />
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
 * system's table components draw it. `Frame` wraps the card-variant table so the
 * rounded border, row dividers and hover state all come from the design system
 * rather than being written here.
 *
 * A table has no title of its own — the page heading names what is on screen.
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
    <Frame>
      <Table variant="card">
        <TableHeader>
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
                  <TableCell
                    className={alignEnd.has(cell.column.id) ? 'text-end' : ''}
                    key={cell.id}
                  >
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
      </Table>
    </Frame>
  )
}
