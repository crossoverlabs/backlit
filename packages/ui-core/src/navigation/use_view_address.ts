/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ViewAddress } from '@usebacklit/protocol'
import { useMemo } from 'react'

import { useManifest } from '../queries/use_manifest.ts'
import { useBrowserUrls, useRouter } from '../router/router_provider.tsx'

/**
 * Parse the current browser location into a Backlit view address, or `null`
 * when the location is outside `basePath`, has a resource without a view, or
 * has invalid percent-encoding. Visiting `basePath` alone maps to the
 * manifest's home view (or `null` until the manifest loads).
 */
export function useViewAddress(): ViewAddress | null {
  const urls = useBrowserUrls()
  const { pathname } = useRouter().useLocation()
  const { manifest } = useManifest()
  const home = manifest === null ? null : manifest.home

  return useMemo(() => {
    const base = urls.basePath
    const isUnderBase = pathname === base || pathname.startsWith(`${base}/`)
    if (!isUnderBase) {
      return null
    }

    let segments: string[]
    try {
      segments = pathname
        .slice(base.length)
        .split('/')
        .filter((segment) => segment !== '')
        .map((segment) => decodeURIComponent(segment))
    } catch (error) {
      if (error instanceof URIError) {
        return null
      }
      throw error
    }

    const [resource, view, ...args] = segments
    if (resource === undefined) {
      return home === null
        ? null
        : { resource: home.resource, view: home.view, args: home.args ?? [] }
    }
    if (view === undefined) {
      return null
    }
    return { resource, view, args }
  }, [urls, pathname, home])
}
