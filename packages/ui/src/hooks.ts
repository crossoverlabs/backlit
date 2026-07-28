/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'

import type { ZoneNode } from '@backlit/contract'

import { useBacklit } from './context.ts'
import type { ZoneIdentity } from './types.ts'

/**
 * The cache key a zone's data is held under: the view, then the zone within it
 * ([[0024]]). The zone's own state joins here when it lands, which is what makes
 * a filter change a different key rather than an invalidation.
 */
function zoneKey(zone: ZoneIdentity) {
  return ['backlit', 'zone', zone.resource, zone.view, zone.id]
}

/**
 * Loads the app-shell manifest. It changes rarely, so it is held indefinitely
 * and shared by every part that reads it — one request backs the whole shell.
 */
export function useManifest() {
  const { client } = useBacklit()

  return useQuery({
    queryKey: ['backlit', 'manifest'],
    queryFn: () => client.getManifest(),
    staleTime: Infinity,
  })
}

/**
 * The area the current address sits in, found by asking which area registered
 * the addressed resource ([[0036]]). Membership is total — a resource is
 * registered *into* an area — so this answers for any view of any resource,
 * including one no menu names.
 *
 * It is a lookup, not a derivation: the manifest already carries the answer.
 * `undefined` means there is nothing to look up yet — the manifest is still in
 * flight, or the address names no resource, as on a host-authored page. The
 * caller decides what that means for its chrome, which is [[0043]]: a region
 * that has not resolved is the host's to draw, not Backlit's to guess.
 */
export function useArea(): string | undefined {
  const { data: manifest } = useManifest()
  const { resource } = useParams({ strict: false })

  if (!manifest || !resource) {
    return undefined
  }

  return Object.keys(manifest.areas).find((area) =>
    manifest.areas[area]?.resources.includes(resource)
  )
}

/**
 * Loads a view node by address. The data is `null` when the view does not exist
 * — the not-found the outlet renders — which is distinct from a query error.
 *
 * There is no cross-navigation `keepPreviousData` here yet: without zone state,
 * an address change is always a different view, which should drop to a skeleton.
 * Keeping the previous view arrives with the state that makes it meaningful.
 */
export function useView(resource: string, view: string) {
  const { client } = useBacklit()

  return useQuery({
    queryKey: ['backlit', 'view', resource, view],
    queryFn: () => client.getView(resource, view),
  })
}

/**
 * Holds one zone's content. The zone is the unit that fetches ([[0045]]) and
 * maps to a query ([[0024]]); everything below it stays a pure function of its
 * node.
 *
 * The node from the whole-view response seeds the cache, so the first render
 * costs no request — a partial is only ever issued on a refresh. The node is
 * self-describing ([[0061]]), so nothing has to be threaded alongside it for
 * this to know what to ask for.
 *
 * A refetch that finds nothing keeps what is on screen: the zone was in the view
 * a moment ago, and blanking a region because a later composition dropped it is
 * worse than showing the last good content.
 */
export function useZone(node: ZoneNode) {
  const { client } = useBacklit()

  const query = useQuery({
    queryKey: zoneKey(node),
    queryFn: () => client.getZone(node.resource, node.view, node.id),
    initialData: node,
    // The seed arrived with the view a moment ago, so it is fresh. Without this
    // it would be stale on arrival and every zone would fire a partial on first
    // paint — the whole-view response paid for, then immediately re-fetched.
    // Refreshing is an invalidation ([[0024]]), which refetches regardless.
    staleTime: Infinity,
  })

  return query.data ?? node
}

/**
 * Refreshes zones by invalidating their cache entries ([[0024]]). Called with no
 * argument it refreshes every zone on the page, which is what a page-level
 * control wants; called with a node it refreshes that one.
 *
 * This is the seam a filter control will drive once zone state lands. Until
 * then it is how a host triggers a partial at all.
 */
export function useZoneRefresh() {
  const queryClient = useQueryClient()

  return useCallback(
    (zone?: ZoneIdentity) => {
      return queryClient.invalidateQueries({
        queryKey: zone ? zoneKey(zone) : ['backlit', 'zone'],
      })
    },
    [queryClient]
  )
}
