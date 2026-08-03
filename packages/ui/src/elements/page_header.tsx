/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { useBacklit } from '../context.ts'
import { useManifest, useView } from '../hooks.ts'

/**
 * The band at the top of a page, naming what is on screen.
 *
 * It sits in the frame rather than in the page, so it stays put while the
 * content scrolls beneath it and has somewhere to put page-level controls when
 * those exist. That is also why it takes the address rather than a title: the
 * frame knows which page is showing, not what that page decided to call itself.
 *
 * The title comes from the view and the icon from the menu entry pointing at it,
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
  rowId,
}: {
  resource: string
  view: string
  /**
   * The row the page was addressed with, for a row view ([[0093]]). It has to
   * be here for the sentence above to stay true: the header reads the view
   * through the same request the page does, and on a row view an address
   * without the row is a different request — one that does not exist.
   */
  rowId?: string
}): React.ReactElement | null {
  const { icons } = useBacklit()
  const { data: manifest } = useManifest()
  const { data: node } = useView(resource, view, rowId)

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
    <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-2 border-b bg-background/88 px-4 backdrop-blur">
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
