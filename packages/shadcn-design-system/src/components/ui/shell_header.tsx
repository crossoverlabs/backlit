import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'
import { Icon } from '../../icons/registry.tsx'

/**
 * The bar across the top of an application. It holds the sidebar trigger, the
 * brand and the breadcrumb on the left, and the search and the user on the
 * right.
 *
 * The bar has its own tokens, `--shell-header-*`, and it is the same in the
 * light and the dark mode. It sets the standard tokens again inside itself
 * from its own tokens, so a breadcrumb, a ghost button or an avatar in the bar
 * reads the bar colours and needs no class of its own. The status text tokens
 * take their status colour, because their usual value is dark text for a
 * light tint.
 *
 * The bar also fits the standard parts to its size: the breadcrumb is 13px,
 * the sidebar trigger is 32px, and the avatar is a round square of 28px.
 *
 * The bar is 3.5rem high. A page that puts the bar above a sidebar sets
 * `--header-height` to the same value on the sidebar provider.
 *
 * The area that comes after the bar, the sidebar and the page, is one surface
 * in the canvas colour with round top corners and a frame line along its top
 * edge. The bar gives the area these styles, so the page does not repeat them.
 * The area clips its content to its round corners, so a page that meets its
 * edges, as in the dark mode, does not fill the corners. The clip makes no
 * scroll container, so a sticky part in the page still sticks.
 */
function ShellHeader({ className, ...props }: React.ComponentProps<'header'>) {
  const variantClasses = getVariantClasses('cn-shell-header', {})
  const classes = cn(
    'sticky top-0 z-20 flex h-14 w-full shrink-0 items-center gap-3 bg-shell-header px-4 text-shell-header-foreground scheme-dark',
    '[--background:var(--shell-header)] [--border:var(--shell-header-border)] [--foreground:var(--shell-header-foreground)] [--input:var(--shell-header-border)] [--muted-foreground:var(--shell-header-muted)] [--muted:var(--shell-header-accent)]',
    '[--destructive-foreground:var(--destructive)] [--info-foreground:var(--info)] [--success-foreground:var(--success)] [--warning-foreground:var(--warning)]',
    '[&_[data-slot=breadcrumb-link]]:font-medium [&_[data-slot=breadcrumb-list]]:text-[13px] [&_[data-slot=breadcrumb-page]]:font-medium [&_[data-slot=breadcrumb-separator]]:text-shell-header-muted/60',
    '[&_[data-slot=sidebar-trigger]]:size-8 [&_[data-slot=sidebar-trigger]]:rounded-lg',
    '[&_[data-slot=avatar-fallback]]:rounded-[10px] [&_[data-slot=avatar-image]]:rounded-[10px] [&_[data-slot=avatar]]:size-7 [&_[data-slot=avatar]]:rounded-[10px] [&_[data-slot=avatar]]:after:rounded-[10px] [&_[data-slot=avatar]]:after:border-shell-header-border',
    '[&+*]:overflow-clip [&+*]:rounded-t-2xl [&+*]:border-t [&+*]:border-sidebar-border [&+*]:bg-sidebar',
    className,
    variantClasses
  )

  return <header data-slot="shell-header" className={classes} {...props} />
}

/**
 * The mark and the name of the application.
 *
 * When a breadcrumb comes after the brand, a slash separates the two. The
 * space around the slash is larger than the space between the items of the
 * breadcrumb, so the brand reads as apart from the trail.
 */
function ShellHeaderBrand({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-shell-header-brand', {})
  const classes = cn(
    'flex shrink-0 items-center gap-2 text-[13px] font-medium [&_img]:size-6 [&_svg:not([class*=size-])]:size-6',
    '[&:has(+[data-slot=breadcrumb])]:after:ms-1 [&:has(+[data-slot=breadcrumb])]:after:font-normal [&:has(+[data-slot=breadcrumb])]:after:text-shell-header-muted/60 [&:has(+[data-slot=breadcrumb])]:after:content-["/"]',
    className,
    variantClasses
  )

  return <div data-slot="shell-header-brand" className={classes} {...props} />
}

/**
 * The button that opens the search. It looks like a field set into the bar,
 * and it shows the keys that open the search when `shortcut` is set.
 */
function ShellHeaderSearch({
  className,
  children,
  shortcut,
  ...props
}: React.ComponentProps<'button'> & {
  /** The keys that open the search, for example "⌘K". */
  shortcut?: string
}) {
  const variantClasses = getVariantClasses('cn-shell-header-search', {})
  const classes = cn(
    'flex h-8 w-64 cursor-pointer items-center gap-2 rounded-xl bg-shell-header-field px-2.5 text-[13px] text-shell-header-muted ring-1 ring-shell-header-border transition-colors outline-none hover:text-shell-header-foreground focus-visible:ring-2 focus-visible:ring-ring',
    className,
    variantClasses
  )

  return (
    <button type="button" data-slot="shell-header-search" className={classes} {...props}>
      <Icon name="search" aria-hidden className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-start">{children ?? 'Search'}</span>
      {shortcut === undefined ? null : (
        <kbd className="flex h-4.5 shrink-0 items-center rounded-md bg-shell-header-accent px-1.5 font-sans text-[10px] font-medium ring-1 ring-shell-header-border ring-inset">
          {shortcut}
        </kbd>
      )}
    </button>
  )
}

/**
 * The group at the end of the bar, for example the search and the user.
 */
function ShellHeaderActions({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-shell-header-actions', {})
  const classes = cn('ms-auto flex shrink-0 items-center gap-2', className, variantClasses)

  return <div data-slot="shell-header-actions" className={classes} {...props} />
}

export { ShellHeader, ShellHeaderBrand, ShellHeaderSearch, ShellHeaderActions }
