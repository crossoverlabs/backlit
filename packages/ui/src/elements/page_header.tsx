/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { SidebarTrigger, useSidebar } from '@backlit/shadcn-design-system'
import { useBacklit } from '../context.ts'
import { useManifest, useView } from '../hooks.ts'

/**
 * The band at the top of a page, naming what is on screen.
 *
 * It sits in the shell rather than in the page, so it holds the control that
 * opens the navigation and has somewhere to put page-level controls when those
 * exist. That is also why it takes the address rather than a title: the
 * shell knows which page is showing, not what that page decided to call itself.
 *
 * The title comes from the view and the icon from the navigation entry pointing at it,
 * so a page is marked with the same icon the navigation marks it with and
 * neither is authored twice. A view naming neither a title nor a line under it
 * draws nothing at all rather than an empty bar.
 *
 * It is one line and stays one line. The title reads at the weight of the
 * content below rather than shouting over it, and the view's line runs on after
 * it and truncates — a bar that grew a second row would push the page down for
 * something the page itself already explains.
 *
 * It reads the view through the same request the page does, so showing the title
 * here costs nothing: both get the one response.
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
  const { icons } = useBacklit()
  const { data: manifest } = useManifest()
  const { data: response } = useView(resource, view, args)

  // The header names the page from the view's own title ([[0051]]). A response
  // that carries no view — an error, a redirect — names nothing, and the
  // header stays away; the page renders the state itself.
  const node = response?.kind === 'success' ? response.node : undefined

  const entry = manifest
    ? Object.values(manifest.areas)
        .flatMap((area) => area.navigation)
        .find((candidate) => candidate.resource === resource && candidate.view === view)
    : undefined

  const Icon = entry?.icon ? icons[entry.icon] : undefined

  if (!node?.title && !node?.description) {
    return null
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-6">
      <SidebarTrigger className={state === 'collapsed' ? '-ml-1' : '-ml-1 md:hidden'} />
      {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" /> : null}
      {node.title ? (
        <h1 className="shrink-0 font-medium text-foreground text-sm">{node.title}</h1>
      ) : null}
      {node.description ? (
        <p className="truncate text-muted-foreground text-sm">{node.description}</p>
      ) : null}
    </header>
  )
}
