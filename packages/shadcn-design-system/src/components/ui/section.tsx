import * as React from 'react'

import { getVariantClasses } from '../../lib/get_variant_classes.ts'
import { cn } from '../../lib/utils.ts'

const sectionLayouts = {
  stacked:
    '[&>[data-slot=section-header]]:col-span-full @3xl/section:has-[>[data-slot=section-aside]]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] @3xl/section:has-[>[data-slot=section-aside]]:gap-x-8',
  annotated:
    '@3xl/section:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl/section:gap-x-8 [&>[data-slot=section-aside]]:col-span-full',
}

/**
 * A named region of a page. A section is a label on the page canvas: it has
 * no surface of its own. A panel (`Card`) gives a surface.
 *
 * The parts:
 *
 * - `SectionHeader`: holds the title, the description and the actions.
 * - `SectionTitle`: the title, an `h2`.
 * - `SectionDescription`: one or two lines below the title.
 * - `SectionActions`: the buttons of the section, at the end of the title
 *   line. When the header is narrow, they go below the description.
 * - `SectionContent`: the main content.
 * - `SectionAside`: content beside the main content, for example a summary
 *   of a record. It is one third of the width and scrolls with the page, so
 *   every panel in it is in reach however tall it is. 32px separate it from
 *   the main content, as in the annotated layout, and more than the 16px
 *   between the panels in a column, so the two columns read as two. When the
 *   section is narrow, it goes below the content.
 *
 * The layouts:
 *
 * - `stacked` (the default): the header is above the content.
 * - `annotated`: the header is in a column at the start, and the content is
 *   in a wider column beside it. A settings page uses it: the title and the
 *   description explain the fields beside them. The actions go below the
 *   description. When the section is narrow, the header goes above the
 *   content.
 *
 * A section can hold sections. A nested section reads as a part of its
 * parent:
 *
 * - Its title is 14px / 600, a label and not a peer of the parent title.
 * - 24px separate the parent header from the first nested section.
 * - A line is above a nested section that follows other content, such as
 *   another section or a panel, with 24px above and below it. It applies at
 *   any depth, so also to a section in a tab panel. No line is above a
 *   nested section that comes first.
 *
 * The width of the section decides the layout, not the width of the window,
 * so a section in a narrow column uses the narrow layout. The section is the
 * size container, and a grid inside it places the parts.
 */
function Section({
  className,
  layout = 'stacked',
  children,
  ...props
}: React.ComponentProps<'section'> & { layout?: keyof typeof sectionLayouts }) {
  const variantClasses = getVariantClasses('cn-section', { layout })

  return (
    <section
      data-slot="section"
      data-layout={layout}
      className={cn(
        '@container/section [[data-slot=section]_&:not(:first-child)]:border-t [[data-slot=section]_&:not(:first-child)]:pt-6',
        className,
        variantClasses
      )}
      {...props}
    >
      <div
        data-slot="section-grid"
        className={cn(
          'grid grid-cols-1 items-start gap-4 has-[>[data-slot=section-content]>[data-slot=section]]:gap-y-6',
          sectionLayouts[layout]
        )}
      >
        {children}
      </div>
    </section>
  )
}

/*
 * The header is a grid of two columns: the title and the description in the
 * first, the actions in the second. The actions span the title row and the
 * description row, so a button taller than the title does not push the
 * description down. The description is 2px below the title. When the header
 * is narrow, or when the section is annotated, the actions span the row
 * below the description.
 */
function SectionHeader({ className, ...props }: React.ComponentProps<'header'>) {
  const variantClasses = getVariantClasses('cn-section-header', {})
  const classes = cn(
    '@container/section-header grid grid-cols-[minmax(0,1fr)_auto] items-start gap-y-0.5',
    className,
    variantClasses
  )

  return <header data-slot="section-header" className={classes} {...props} />
}

function SectionTitle({ className, ...props }: React.ComponentProps<'h2'>) {
  const variantClasses = getVariantClasses('cn-section-title', {})
  const classes = cn(
    'col-start-1 min-w-0 font-heading text-lg leading-7 font-medium tracking-[-0.01em] wrap-anywhere text-foreground',
    '[[data-slot=section]_[data-slot=section]_&]:text-sm [[data-slot=section]_[data-slot=section]_&]:leading-5 [[data-slot=section]_[data-slot=section]_&]:font-semibold [[data-slot=section]_[data-slot=section]_&]:tracking-normal',
    className,
    variantClasses
  )

  return <h2 data-slot="section-title" className={classes} {...props} />
}

function SectionDescription({ className, ...props }: React.ComponentProps<'p'>) {
  const variantClasses = getVariantClasses('cn-section-description', {})
  const classes = cn(
    'col-start-1 max-w-prose text-sm text-muted-foreground',
    className,
    variantClasses
  )

  return <p data-slot="section-description" className={classes} {...props} />
}

function SectionActions({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-section-actions', {})
  const classes = cn(
    'col-span-full mt-2 flex flex-wrap items-center gap-2',
    '@lg/section-header:[[data-layout=stacked]>*>[data-slot=section-header]>&]:col-span-1 @lg/section-header:[[data-layout=stacked]>*>[data-slot=section-header]>&]:col-start-2 @lg/section-header:[[data-layout=stacked]>*>[data-slot=section-header]>&]:row-[1/span_2] @lg/section-header:[[data-layout=stacked]>*>[data-slot=section-header]>&]:ms-6 @lg/section-header:[[data-layout=stacked]>*>[data-slot=section-header]>&]:mt-0 @lg/section-header:[[data-layout=stacked]>*>[data-slot=section-header]>&]:min-h-7',
    className,
    variantClasses
  )

  return <div data-slot="section-actions" className={classes} {...props} />
}

function SectionContent({ className, ...props }: React.ComponentProps<'div'>) {
  const variantClasses = getVariantClasses('cn-section-content', {})
  const classes = cn(
    'flex min-w-0 flex-col gap-4 has-[>[data-slot=section]]:gap-6',
    className,
    variantClasses
  )

  return <div data-slot="section-content" className={classes} {...props} />
}

function SectionAside({ className, ...props }: React.ComponentProps<'aside'>) {
  const variantClasses = getVariantClasses('cn-section-aside', {})
  const classes = cn('flex min-w-0 flex-col gap-4', className, variantClasses)

  return <aside data-slot="section-aside" className={classes} {...props} />
}

export {
  Section,
  SectionActions,
  SectionAside,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
}
