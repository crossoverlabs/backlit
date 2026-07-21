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
import { type ColumnDef, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table.tsx'
import { useBacklit } from '../context.ts'
import { FallbackDisplay } from '../primitives/display.tsx'
import type { FieldCellProps, FieldPrimitive, RowData, TableBlockProps } from '../types.ts'

/**
 * Resolves the display primitive for a field from the registry, falling back to
 * a plain renderer (with a dev warning) when a kind has none.
 */
function FieldCell({ field, value }: FieldCellProps): React.ReactElement {
  const { primitives } = useBacklit()
  const Primitive = (primitives[`${field.kind}Display`] ?? FallbackDisplay) as FieldPrimitive
  return <Primitive field={field} value={value} parent={TableBlock} />
}

/**
 * Renders a protocol `table` node with TanStack Table for the data model and
 * coss ui primitives for the markup. Each cell resolves its display renderer
 * from the registry by `field.kind`, so a host can override how a field looks.
 */
export function TableBlock({ node }: TableBlockProps): React.ReactElement {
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
  const table = useReactTable<RowData>({
    data: node.data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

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
