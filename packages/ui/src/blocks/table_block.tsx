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
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import type { TableNode } from '@backlit/contract'

import { useBacklit } from '../context.ts'
import type { FieldCellProps, FieldPrimitive, RowData, TableBlockProps } from '../types.ts'

/**
 * Resolves the display primitive for a field from the registry, falling back to
 * the registry's `fallback` (a plain renderer with a dev warning) when a kind
 * has none. The cell half of the block, exported so a custom table can reuse the
 * registry-backed cell without reimplementing resolution.
 */
export function FieldCell({ field, value }: FieldCellProps): React.ReactElement {
  const { primitives } = useBacklit()
  const Primitive = (primitives[`${field.kind}Display`] ?? primitives.fallback) as FieldPrimitive
  return <Primitive field={field} value={value} parent={TableBlock} />
}

/**
 * Builds the TanStack instance for a `table` node: one column per field, each
 * cell delegating to `FieldCell`. The state half of the block, exported so a
 * host that only reskins the markup can drive it from the same model.
 */
export function useTableModel(node: TableNode): TableInstance<RowData> {
  const columns = useMemo<ColumnDef<RowData>[]>(() => {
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
  return useReactTable<RowData>({
    data: node.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })
}

/**
 * Renders a protocol `table` node: `useTableModel` for the data model, coss ui
 * primitives for the markup. Each cell resolves its display renderer from the
 * registry by `field.kind`, so a host can override how a field looks — or import
 * `useTableModel` and `FieldCell` to reskin the block wholesale.
 */
export function TableBlock({ node }: TableBlockProps): React.ReactElement {
  const table = useTableModel(node)

  return (
    <Table>
      {node.meta.title ? <TableCaption>{node.meta.title}</TableCaption> : null}
      <TableHeader>
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow key={headerGroup.id}>
            {headerGroup.headers.map((header) => (
              <TableHead key={header.id}>
                {header.isPlaceholder
                  ? null
                  : flexRender(header.column.columnDef.header, header.getContext())}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <TableCell key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
