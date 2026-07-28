/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'

import { Skeleton } from '@backlit/design-system'
import { useManifest } from '../../hooks.ts'

/**
 * The app's name and logo, taken from the preferences it declared on the server.
 * Both are optional, and an app that set neither gets nothing here rather than a
 * placeholder name.
 *
 * It checks whether the manifest is still loading rather than only reading the
 * preferences, because an app with no name set and a manifest that has not
 * arrived both look like empty preferences — and only one of them should hold
 * space for something about to appear.
 *
 * The logo is whatever URL the app gave and is served by the application; it is
 * only constrained to a row-sized box here. When a name is shown beside it the
 * logo is decorative and its alt text is empty, so screen readers announce the
 * name once. With no name, the logo is what identifies the app and is labelled.
 */
export function BacklitBrand(): React.ReactElement | null {
  const { data: manifest, isPending } = useManifest()

  if (isPending) {
    return <Skeleton className="mx-2 my-1 h-5 w-28" />
  }

  const { title, logo } = manifest?.preferences ?? {}
  if (!title && !logo) {
    return null
  }

  return (
    <div className="flex items-center gap-2 px-2 py-1">
      {logo ? <img alt={title ? '' : 'App logo'} className="size-5" src={logo} /> : null}
      {title ? <span className="font-heading font-semibold text-base">{title}</span> : null}
    </div>
  )
}
