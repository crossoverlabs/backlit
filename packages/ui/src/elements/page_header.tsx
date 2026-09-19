/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import React from 'react'
import type { ViewBreadcrumb } from '@backlit/contract'

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  SidebarTrigger,
  useSidebar,
} from '@backlit/shadcn-design-system'
import { useBacklit } from '../context.ts'
import { FieldValue } from '../primitives/field_value.tsx'
import { useView } from '../hooks.ts'

/**
 * Draws the page's own record as the last crumb ([[0184]]).
 *
 * The fields go through `FieldValue`, the way every other block draws a field,
 * so a status is the same badge the table draws and a field carrying a `link`
 * is the same link.
 *
 * It is a plain item rather than `BreadcrumbPage`, which is a `role="link"`
 * span. A field may carry its own link, and a link inside a link is not
 * something a screen reader can report. The item is marked as the current page
 * instead.
 */
function BreadcrumbRecord({
  record,
}: {
  record: NonNullable<ViewBreadcrumb['record']>
}): React.ReactElement {
  return (
    <BreadcrumbItem aria-current="page" className="gap-2 text-foreground">
      {record.fields.map((field) => (
        <FieldValue key={field.name} field={field} value={record.data[field.name]} />
      ))}
    </BreadcrumbItem>
  )
}

/**
 * Draws the trail above the page and the crumb that names it ([[0184]]).
 *
 * The ancestors are complete addresses, so each one draws as a link through the
 * host's link component and carries the search state its view opens with
 * ([[0169]]). `mode` and `primary` are inert on a crumb and are not read.
 *
 * The last crumb is the record when the view sent one, and the title when it
 * did not, so the page is never left unnamed and the title is never drawn
 * twice.
 */
function PageBreadcrumb({
  breadcrumb,
  title,
}: {
  breadcrumb: ViewBreadcrumb
  title?: string
}): React.ReactElement {
  const { link: Link, icons } = useBacklit()
  const last =
    breadcrumb.record !== undefined ? (
      <BreadcrumbRecord record={breadcrumb.record} />
    ) : title !== undefined ? (
      <BreadcrumbItem>
        <BreadcrumbPage className="font-medium">{title}</BreadcrumbPage>
      </BreadcrumbItem>
    ) : null

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-sm">
        {breadcrumb.ancestors.map((ancestor, index) => {
          const Icon = ancestor.icon === undefined ? undefined : icons[ancestor.icon]
          const args = (ancestor.args ?? []).map(String)

          return (
            // The separator is a sibling and not a child: both are list items,
            // and a list item inside a list item is not valid.
            //
            // The trail is fixed per response and two crumbs may share their
            // text, so the index is the stable key here.
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <React.Fragment key={index}>
              <BreadcrumbItem className="shrink-0">
                <BreadcrumbLink
                  render={
                    <Link
                      resource={ancestor.resource}
                      view={ancestor.view}
                      {...(args.length > 0 && { args })}
                      {...(ancestor.search !== undefined && { search: ancestor.search })}
                    />
                  }
                >
                  {Icon ? <Icon className="size-4 shrink-0" /> : null}
                  {ancestor.text}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </React.Fragment>
          )
        })}
        {last}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

/**
 * The band at the top of a page, naming what is on screen.
 *
 * It sits in the shell rather than in the page, so it holds the control that
 * opens the navigation and has somewhere to put page-level controls when those
 * exist. That is also why it takes the address rather than a title: the
 * shell knows which page is showing, not what that page decided to call itself.
 *
 * The title comes from the view. A view naming neither a title nor a line under
 * it draws nothing at all rather than an empty bar.
 *
 * No icon stands beside the title. The navigation already marks the page, and
 * the header sits beside that navigation, so the same picture twice says
 * nothing. An icon here belongs to a crumb ([[0184]]), which names a view the
 * reader is not on.
 *
 * A view that sent a breadcrumb draws that instead of the bare title ([[0184]]),
 * and the description is left off with it: the trail is what the line is for,
 * and a sentence running on after it leaves the crumbs no room.
 *
 * It is one line and stays one line. The title reads at the weight of the
 * content below rather than shouting over it, and the view's line runs on after
 * it and truncates — a bar that grew a second row would push the page down for
 * something the page itself already explains. When the line is too short the
 * ancestors give way first, because the last crumb is what names the page.
 *
 * It reads the view through the same request the page does, so showing the title
 * here costs nothing: both get the one response.
 *
 * A modal and a drawer never reach here. A view opened over the page draws
 * through the view dialog, and only the shell draws this.
 */
export function BacklitPageHeader({
  resource,
  view,
  args,
}: {
  resource: string
  view: string
  /**
   * The args the page was addressed with, for a view with params
   * ([[0094]], [[0098]]). They have to be here for the sentence above to stay
   * true: the header reads the view through the same request the page does,
   * and an address without its args is a different request — one that does
   * not exist.
   */
  args?: string[]
}): React.ReactElement | null {
  const { state } = useSidebar()
  const { data: response } = useView(resource, view, args)

  // The header names the page from the view's own title ([[0051]]). A response
  // that carries no view — an error, a redirect — names nothing, and the
  // header stays away; the page renders the state itself.
  const node = response?.kind === 'success' ? response.node : undefined
  const breadcrumb = node?.breadcrumb

  if (!breadcrumb && !node?.title && !node?.description) {
    return null
  }

  return (
    <header className="bl-page-header flex h-16 shrink-0 items-center gap-2 border-b px-6">
      <SidebarTrigger className={state === 'collapsed' ? '-ml-1' : '-ml-1 md:hidden'} />
      {breadcrumb ? (
        <PageBreadcrumb breadcrumb={breadcrumb} {...(node.title && { title: node.title })} />
      ) : (
        <>
          {node.title ? (
            <h1 className="shrink-0 font-medium text-foreground text-sm">{node.title}</h1>
          ) : null}
          {node.description ? (
            <p className="truncate text-muted-foreground text-sm">{node.description}</p>
          ) : null}
        </>
      )}
    </header>
  )
}
