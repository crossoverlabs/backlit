/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from '@backlit/shadcn-design-system'
import { useManifest } from '../../hooks.ts'

/**
 * The app's name and logo, taken from the preferences it declared on the server.
 * Both are optional, and an app that set neither gets nothing here rather than a
 * placeholder name.
 *
 * The row is a menu button of size `lg`, which is how the sidebar story composes
 * a brand row. The button is what makes the row answer to the icon rail: it
 * squares itself and hides the name when the sidebar collapses. The row names
 * nothing to go to, so it renders a `div` rather than a link.
 *
 * It checks whether the manifest is still loading rather than only reading the
 * preferences, because an app with no name set and a manifest that has not
 * arrived both look like empty preferences — and only one of them should hold
 * space for something about to appear.
 *
 * The logo is whatever URL the app gave and is served by the host; it is
 * only constrained to a row-sized box here. When a name is shown beside it the
 * logo is decorative and its alt text is empty, so screen readers announce the
 * name once. With no name, the logo is what identifies the app and is labelled.
 *
 * `logoVariant` says what the image is. A mark is a square that stands beside
 * the name. A wordmark holds the name already, so the row draws the image
 * alone and the title becomes the text of the image.
 *
 * `logoHeight` is how tall the image is drawn, because one height does not
 * suit every file: a wordmark with its own margin needs more than one that is
 * trimmed. A row that is not tall enough for the value grows to hold it.
 */
export function BacklitBrand(): React.ReactElement | null {
  const { data: manifest, isPending } = useManifest()

  if (isPending) {
    return (
      <SidebarMenu className="min-w-0 flex-1">
        <SidebarMenuItem>
          <SidebarMenuSkeleton showIcon />
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  const { title, logo, logoVariant = 'mark', logoHeight = 32 } = manifest?.preferences ?? {}
  if (!title && !logo) {
    return null
  }

  /*
   * A wordmark carries the name in the image, so no text stands beside it and
   * the image keeps its own width. The rail of a collapsed sidebar is the
   * width of one icon, and a wide image does not fit it, so the row is not
   * drawn there. An app that wants a mark on the rail declares a mark.
   */
  if (logo !== undefined && logoVariant === 'wordmark') {
    return (
      <SidebarMenu className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" className="h-auto min-h-12" render={<div />}>
            <img
              alt={title ?? 'App logo'}
              className="w-auto max-w-full object-contain"
              src={logo}
              style={{ height: logoHeight }}
            />
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    )
  }

  return (
    <SidebarMenu className="min-w-0 flex-1">
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" render={<div />}>
          {logo ? (
            <img
              alt={title ? '' : 'App logo'}
              className="shrink-0 rounded-lg object-contain"
              src={logo}
              style={{ height: logoHeight, width: logoHeight }}
            />
          ) : null}
          {title ? <span className="truncate font-heading font-semibold">{title}</span> : null}
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
