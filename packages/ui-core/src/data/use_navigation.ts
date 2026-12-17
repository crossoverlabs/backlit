/*
 * @usebacklit/ui-core
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useMemo } from 'react'

import { useRouter } from '../router/router.tsx'
import type { NavigationEntry, ShellNavigationEntry } from '../types.ts'
import { useData } from './data_provider.tsx'
import { useManifest } from './use_manifest.ts'
import { useViewAddress } from './use_view_address.ts'

/**
 * Gives the navigation entries for the shell, each with `active`. The entries
 * start from the manifest, with each view address turned into a path under
 * `basePath`. When the app passes `transformNavigation`, it transforms the list so a
 * custom page can be added, reordered, renamed or hidden.
 *
 * An entry is active when its path matches the current location. When no
 * entry matches the current path, a manifest entry is active on the home view
 * or on any view of its resource.
 */
export function useNavigation(
  transformNavigation?: (entries: NavigationEntry[]) => NavigationEntry[]
): ShellNavigationEntry[] {
  const { viewPaths } = useData()
  const { pathname } = useRouter().useLocation()
  const { manifest } = useManifest()
  const current = useViewAddress()

  return useMemo(() => {
    const manifestEntries = manifest === null ? [] : manifest.navigation
    const resourceByPath = new Map<string, string>()
    const fromManifest: NavigationEntry[] = manifestEntries.map((entry) => {
      const to = viewPaths.pathOf(entry.to)
      resourceByPath.set(to, entry.to.resource)
      return { label: entry.label, to }
    })

    const entries =
      transformNavigation === undefined ? fromManifest : transformNavigation(fromManifest)
    const hasExactPathMatch = entries.some((entry) => entry.to === pathname)
    const currentViewPath = current === null ? null : viewPaths.pathOf(current)
    const hasExactViewMatch =
      !hasExactPathMatch &&
      currentViewPath !== null &&
      entries.some((entry) => entry.to === currentViewPath)

    return entries.map((entry) => {
      let active: boolean
      if (hasExactPathMatch) {
        active = entry.to === pathname
      } else if (hasExactViewMatch) {
        active = entry.to === currentViewPath
      } else {
        active = current !== null && resourceByPath.get(entry.to) === current.resource
      }
      return { label: entry.label, to: entry.to, active }
    })
  }, [viewPaths, pathname, manifest, current, transformNavigation])
}
