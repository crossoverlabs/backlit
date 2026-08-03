/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback } from 'react'
import { useToastManager } from '@backlit/design-system'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { ActionResult, ZoneNode } from '@backlit/contract'

import { useBacklit } from './context.ts'
import { reportExtensionParity } from './utils.ts'

/**
 * Builds the cache key one zone's data is stored under: the resource, the view
 * within it, then the zone within that.
 *
 * It takes the three strings rather than a zone node because callers that
 * refresh a zone often do not have the node — a button in the sidebar knows only
 * which zone it targets.
 */
function zoneKey(resource: string, view: string, id: string, rowId?: string) {
  return ['backlit', 'zone', resource, view, id, rowId]
}

/**
 * Fetches the manifest: the payload the frontend boots from, listing the app's
 * areas, their resources and their menus.
 *
 * It never goes stale, so the request is made once and every component that
 * reads it shares that one result for the lifetime of the page.
 *
 * It is also where the two sides' extensions are compared, because every way of
 * booting the frontend reads the manifest — including an application that draws
 * its own frame instead of Backlit's shell.
 */
export function useManifest() {
  const { client, extensions } = useBacklit()

  const manifest = useQuery({
    queryKey: ['backlit', 'manifest'],
    queryFn: () => client.getManifest(),
    staleTime: Infinity,
  })

  reportExtensionParity(extensions, manifest.data?.extensions)

  return manifest
}

/**
 * Finds which area a resource belongs to. Every resource is registered into
 * exactly one area, so this answers for any resource, including one that appears
 * in no menu.
 *
 * The resource is a parameter rather than something read from the URL, because
 * the component calling this is rendered by the application's router and already
 * knows which resource it is showing.
 *
 * Passing no resource — on a landing page, or a screen the application wrote
 * itself — returns the first area the app declared. `Manifest.areas` keeps the
 * order they were declared in, so the first key is the app's main area.
 *
 * Returns `undefined` only when there is no answer to give: the manifest has not
 * arrived, or the app declared no areas at all.
 */
export function useArea(resource?: string): string | undefined {
  const { data: manifest } = useManifest()

  if (!manifest) {
    return undefined
  }

  const areas = Object.keys(manifest.areas)
  const owning = resource
    ? areas.find((area) => manifest.areas[area]?.resources.includes(resource))
    : undefined

  return owning ?? areas[0]
}

/**
 * Fetches one view by resource and view name. Data of `null` means the view does
 * not exist, which is a different outcome from the request failing.
 *
 * Previous data is deliberately not kept across a change of address: every
 * address is a different view, so the page drops to its loading state rather
 * than showing the last view's content under the new one's name.
 */
export function useView(resource: string, view: string, rowId?: string) {
  const { client } = useBacklit()

  return useQuery({
    // The row is part of the key, so two rows of one view are two entries
    // rather than one that keeps being replaced ([[0093]]).
    queryKey: ['backlit', 'view', resource, view, rowId],
    queryFn: () => client.getView(resource, view, rowId),
  })
}

/**
 * Holds the current content of one zone, and refetches just that zone when it is
 * refreshed. Everything rendered below a zone is a plain function of the node
 * this returns.
 *
 * The node passed in already came down with the view, so it seeds the cache and
 * the first render costs no request. A request is only made when the zone is
 * refreshed. A zone node carries its own resource, view and id, so nothing else
 * has to be passed alongside it.
 *
 * A refetch that comes back empty keeps whatever is already on screen. The zone
 * was in the view a moment ago, and blanking part of the page because a later
 * response dropped it is worse than showing content that is slightly old.
 */
export function useZone(node: ZoneNode) {
  const { client } = useBacklit()

  const query = useQuery({
    queryKey: zoneKey(node.resource, node.view, node.id, node.rowId),
    queryFn: () => client.getZone(node.resource, node.view, node.id, node.rowId),
    initialData: node,
    // The seeded node arrived with the view moments ago, so it counts as fresh.
    // Without this, every zone would treat its seed as stale and immediately
    // refetch on first paint — paying for the view response, then discarding it.
    // Refreshing invalidates the entry, which refetches whatever this says.
    staleTime: Infinity,
  })

  return query.data ?? node
}

/**
 * Returns a function that refreshes zones by discarding their cached data.
 *
 * Called with no arguments it refreshes every zone on the page. Called with a
 * resource, view and zone id it refreshes only that zone. The three are separate
 * arguments because the control triggering a refresh usually sits outside the
 * zone it targets and has no node to pass.
 */
export function useZoneRefresh() {
  const queryClient = useQueryClient()

  return useCallback(
    (resource?: string, view?: string, id?: string, rowId?: string) => {
      const address =
        resource && view && id ? zoneKey(resource, view, id, rowId) : ['backlit', 'zone']
      return queryClient.invalidateQueries({ queryKey: address })
    },
    [queryClient]
  )
}

/**
 * Returns a function that carries out what an action answered with ([[0092]]):
 * it shows whatever the action said, then does the one thing it asked the
 * screen to do.
 *
 * The notices come first in every case, because a redirect takes the screen
 * away and the queue lives above it — a notice raised here is still on the page
 * that is landed on.
 *
 * There is only ever one outcome, so this is a choice and never an order of
 * operations: a handler that redirects cannot also have asked for a refresh.
 *
 * Refreshing names zones by id alone. A zone id is unique within its view and a
 * page shows one view, so matching on the id is enough — and it means an action
 * can name a zone without knowing which view the person is looking at, which it
 * has no way to learn. Naming none refreshes everything the page is built from,
 * the view included, since a page with no zones would otherwise refresh nothing.
 */
export function useActionResult() {
  const { navigate } = useBacklit()
  const toast = useToastManager()
  const queryClient = useQueryClient()

  return useCallback(
    (result: ActionResult) => {
      if (!result.ok) {
        return
      }

      for (const notice of result.notify ?? []) {
        toast.add({
          ...(notice.title !== undefined && { title: notice.title }),
          description: notice.text,
          ...(notice.tone !== undefined && { type: notice.tone }),
        })
      }

      const outcome = result.outcome
      if (outcome === undefined) {
        return
      }

      if (outcome.kind === 'redirect') {
        navigate({
          resource: outcome.resource,
          view: outcome.view,
          ...(outcome.rowId !== undefined && { rowId: outcome.rowId }),
        })
        return
      }

      const named = outcome.zones
      if (named === undefined || named.length === 0) {
        void queryClient.invalidateQueries({ queryKey: ['backlit'] })
        return
      }

      void queryClient.invalidateQueries({
        predicate: (query) => {
          const [, kind, , , id] = query.queryKey as string[]
          return kind === 'zone' && id !== undefined && named.includes(id)
        },
      })
    },
    [navigate, toast, queryClient]
  )
}
