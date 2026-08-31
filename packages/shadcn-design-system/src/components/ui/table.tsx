import * as React from "react"
import {
  ArrowDownIcon,
  CaretUpDownIcon,
  ArrowUpIcon,
} from "@phosphor-icons/react"

import { getVariantClasses } from "@/lib/get-variant-classes"
import { cn } from "@/lib/utils"

type TableSortDirection = "asc" | "desc"

const ariaSortByDirection = {
  asc: "ascending",
  desc: "descending",
} as const

function Table({
  className,
  bordered = false,
  striped = false,
  ...props
}: React.ComponentProps<"table"> & {
  bordered?: boolean
  striped?: boolean
}) {
  const containerClasses = getVariantClasses("cn-table-container", {
    bordered: bordered ? "columns" : null,
    striped: striped ? "alternate" : null,
  })
  const variantClasses = getVariantClasses("cn-table", {
    bordered: bordered ? "columns" : null,
    striped: striped ? "alternate" : null,
  })

  return (
    <div
      data-slot="table-container"
      className={cn("relative w-full overflow-x-auto", containerClasses)}
    >
      <table
        data-slot="table"
        data-bordered={bordered || undefined}
        data-striped={striped || undefined}
        className={cn(
          "w-full caption-bottom text-sm",
          bordered &&
            "border-collapse [&_td]:border-r [&_td]:border-border [&_td:last-child]:border-r-0 [&_th]:border-r [&_th]:border-border [&_th:last-child]:border-r-0",
          striped &&
            "[&_tbody_tr:nth-child(even)]:bg-muted/50 [&_tbody_tr:nth-child(even)]:hover:bg-muted/60 [&_tbody_tr:nth-child(even)[data-state=selected]]:bg-muted",
          className,
          variantClasses
        )}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  const variantClasses = getVariantClasses("cn-table-header", {})
  const classes = cn("[&_tr]:border-b", className, variantClasses)

  return (
    <thead data-slot="table-header" className={classes} {...props} />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  const variantClasses = getVariantClasses("cn-table-body", {})
  const classes = cn("[&_tr:last-child]:border-0", className, variantClasses)

  return (
    <tbody data-slot="table-body" className={classes} {...props} />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  const variantClasses = getVariantClasses("cn-table-footer", {})
  const classes = cn(
    "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
    className,
    variantClasses
  )

  return (
    <tfoot data-slot="table-footer" className={classes} {...props} />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  const variantClasses = getVariantClasses("cn-table-row", {})
  const classes = cn(
    "border-b transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
    className,
    variantClasses
  )

  return (
    <tr data-slot="table-row" className={classes} {...props} />
  )
}

function TableHead({
  className,
  sticky,
  stickyOffset = 0,
  style,
  sortable = false,
  sortDirection,
  onSort,
  children,
  ...props
}: React.ComponentProps<"th"> & {
  sticky?: boolean | "left" | "right"
  stickyOffset?: number
  sortable?: boolean
  sortDirection?: TableSortDirection | false
  onSort?: () => void
}) {
  const stickySide =
    sticky === true ? "left" : sticky === false ? undefined : sticky
  const direction = sortable && sortDirection ? sortDirection : undefined
  const ariaSort = !sortable
    ? undefined
    : direction
      ? ariaSortByDirection[direction]
      : "none"

  const variantClasses = getVariantClasses("cn-table-head", {
    sticky: stickySide ?? null,
    sort: sortable ? (direction ?? "none") : null,
  })
  const classes = cn(
    "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
    stickySide === "left" &&
      "sticky z-20 bg-background shadow-[1px_0_0_0_var(--border)]",
    stickySide === "right" &&
      "sticky z-20 bg-background shadow-[-1px_0_0_0_var(--border)]",
    className,
    variantClasses
  )

  return (
    <th
      data-slot="table-head"
      data-sticky={stickySide}
      data-sort={sortable ? (direction ?? "none") : undefined}
      aria-sort={ariaSort}
      className={classes}
      style={{
        ...style,
        ...(stickySide === "left"
          ? { left: stickyOffset }
          : stickySide === "right"
            ? { right: stickyOffset }
            : undefined),
      }}
      {...props}
    >
      {sortable ? (
        <TableSortButton direction={direction} onClick={onSort}>
          {children}
        </TableSortButton>
      ) : (
        children
      )}
    </th>
  )
}

function TableSortButton({
  className,
  direction,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  direction?: TableSortDirection
}) {
  const variantClasses = getVariantClasses("cn-table-sort-button", {
    sort: direction ?? "none",
  })
  const classes = cn(
    "group/table-sort inline-flex cursor-pointer items-center gap-1 rounded-sm font-medium outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
    className,
    variantClasses
  )

  const SortIcon =
    direction === "asc"
      ? ArrowUpIcon
      : direction === "desc"
        ? ArrowDownIcon
        : CaretUpDownIcon

  return (
    <button
      type="button"
      data-slot="table-sort-button"
      data-sort={direction ?? "none"}
      className={classes}
      {...props}
    >
      {children}
      <SortIcon
        aria-hidden
        className={cn(
          "size-3.5 shrink-0 opacity-50 transition-opacity group-hover/table-sort:opacity-100",
          direction && "opacity-100"
        )}
      />
    </button>
  )
}

function TableCell({
  className,
  sticky,
  stickyOffset = 0,
  style,
  ...props
}: React.ComponentProps<"td"> & {
  sticky?: boolean | "left" | "right"
  stickyOffset?: number
}) {
  const stickySide =
    sticky === true ? "left" : sticky === false ? undefined : sticky

  const variantClasses = getVariantClasses("cn-table-cell", {
    sticky: stickySide ?? null,
  })
  const classes = cn(
    "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
    stickySide === "left" &&
      "sticky z-10 bg-card shadow-[1px_0_0_0_var(--border)]",
    stickySide === "right" &&
      "sticky z-10 bg-card shadow-[-1px_0_0_0_var(--border)]",
    className,
    variantClasses
  )

  return (
    <td
      data-slot="table-cell"
      data-sticky={stickySide}
      className={classes}
      style={{
        ...style,
        ...(stickySide === "left"
          ? { left: stickyOffset }
          : stickySide === "right"
            ? { right: stickyOffset }
            : undefined),
      }}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  const variantClasses = getVariantClasses("cn-table-caption", {})
  const classes = cn(
    "mt-4 text-sm text-muted-foreground",
    className,
    variantClasses
  )

  return (
    <caption data-slot="table-caption" className={classes} {...props} />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
  TableSortButton,
}
