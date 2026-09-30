import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { SidebarInset, SidebarProvider } from './sidebar.tsx'

/**
 * The frame of an application: an optional bar across the top, a sidebar,
 * and the page beside the sidebar.
 *
 * The frame owns the layout, and the application fills the slots:
 *
 * - `header`: the bar across the top, usually a `ShellHeader`. With a bar,
 *   the frame sets `--header-height`, so the sidebar starts under the bar,
 *   and the area under the bar gets round top corners.
 * - `sidebar`: a `Sidebar`. Give it the `inset` variant, so it sits on the
 *   canvas beside the page sheet.
 * - `notice`: a line across the top of the page, for example a banner about a
 *   lost connection. It spans the full width of the page, above the content.
 * - `children`: the page. It sits in a content box that is at most 1280px
 *   wide and centred, with 32px of padding at the top, 24px at the bottom,
 *   and 24px at the sides, or 48px at the sides from 1024px up.
 *
 * The content box stacks the blocks of the page 16px apart. A `Section` is a
 * larger part of the page, so it stands 24px apart from the blocks before
 * and after it. The page header stands 8px further from what follows it, so
 * the first section starts 32px below the header.
 *
 * A theme changes the content box with `--bl-content-max-width` and
 * `--bl-content-padding`, and adds other rules through the `bl-shell-content`
 * class.
 */
function AppShell({
  header,
  sidebar,
  notice,
  children,
  className,
  style,
  ...props
}: Omit<React.ComponentProps<typeof SidebarProvider>, 'children'> & {
  header?: React.ReactNode
  sidebar: React.ReactNode
  notice?: React.ReactNode
  children?: React.ReactNode
}) {
  const variantClasses = getVariantClasses('cn-app-shell', {})
  const hasHeader = header !== undefined && header !== null

  return (
    <SidebarProvider
      className={cn(hasHeader && 'min-h-svh flex-col', className, variantClasses)}
      style={{
        ...(hasHeader && { '--header-height': '3.5rem' }),
        ...style,
      }}
      {...props}
    >
      {header}
      <div data-slot="app-shell-body" className="flex min-h-0 w-full flex-1">
        {sidebar}
        <SidebarInset>
          {notice}
          <div
            data-slot="app-shell-content"
            className="bl-shell-content mx-auto flex w-full max-w-[var(--bl-content-max-width,80rem)] flex-1 flex-col gap-4 p-[var(--bl-content-padding,2rem_1.5rem_1.5rem)] lg:p-[var(--bl-content-padding,2rem_3rem_1.5rem)] [&>[data-slot=page-header]]:mb-2 [&>[data-slot=section]+*]:mt-2 [&>[data-slot=section]:not(:first-child)]:mt-2"
          >
            {children}
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}

export { AppShell }
