/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { useCallback, useSyncExternalStore } from 'react'
import { useDebounced, useToastManager } from '@backlit/design-system'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Response, SuccessResponse, ZoneNode } from '@backlit/contract'

import { useBacklit } from './context.ts'
import type { BannerEntry } from './types.ts'
import { reportExtensionParity } from './utils.ts'

/**
 * Builds the cache key one zone's data is stored under: the resource, the view
 * within it, the zone within that, and the args the view was addressed with.
 *
 * It takes the strings rather than a zone node because callers that refresh a
 * zone often do not have the node — a button in the sidebar knows only which
 * zone it targets.
 */
function zoneKey(resource: string, view: string, zone: string, args?: string[]) {
  return ['backlit', 'zone', resource, view, zone, ...(args ?? [])]
}

/**
 * Fetches the manifest: what the client boots from, listing the app's areas,
 * their resources and their navigation.
 *
 * It never goes stale, so the request is made once and every component that
 * reads it shares that one result for the lifetime of the page.
 *
 * It is also where the two sides' extensions are compared, because every way
 * of booting the client reads the manifest — including a host that draws its
 * own shell instead of Backlit's.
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
 * exactly one area, so this finds the area for any resource, including one that
 * appears in no navigation.
 *
 * The resource is a parameter rather than something read from the URL, because
 * the component calling this is rendered by the host's router and already
 * knows which resource it is showing.
 *
 * Passing no resource — on a landing page, or a screen the host wrote itself —
 * returns the first area the app declared. `Manifest.areas` keeps the order
 * they were declared in, so the first key is the app's main area.
 *
 * Returns `undefined` only when there is no result: the manifest has
 * not arrived, or the app declared no areas at all.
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
 * Fetches one view by its address. Data is the protocol response as it came
 * ([[0107]]): a success response that contains the view node, a redirect, or
 * an error response the page renders its fallback from. A fetch that produces
 * no protocol response throws.
 *
 * Previous data is deliberately not kept across a change of address: every
 * address is a different view, so the page drops to its loading state rather
 * than showing the last view's content under the new one's name.
 */
export function useView(resource: string, view: string, args?: string[]) {
  const { client } = useBacklit()

  return useQuery({
    // The args are part of the key, so two records of one view are two
    // entries rather than one that keeps being replaced ([[0094]]).
    queryKey: ['backlit', 'view', resource, view, ...(args ?? [])],
    queryFn: () => client.getView(resource, view, args),
  })
}

/**
 * Holds the current content of one zone, and refetches just that zone when it
 * is refreshed. Everything rendered below a zone is a plain function of the
 * response this returns: a success response that contains the zone node, or
 * an error response the zone renders its fallback from, in its own region
 * ([[0107]]).
 *
 * The node passed in already came down with the view, so it seeds the cache
 * and the first render costs no request. The seed is wrapped back into the
 * success response it arrived under, so the cache holds protocol responses
 * and nothing else. A request is only made when the zone is refreshed. A zone
 * node carries its own address, so nothing else has to be passed alongside
 * it.
 */
export function useZone(node: ZoneNode) {
  const { client } = useBacklit()

  const query = useQuery({
    queryKey: zoneKey(node.resource, node.view, node.name, node.args),
    queryFn: () => client.getZone(node.resource, node.view, node.name, node.args),
    initialData: { kind: 'success', status: 200, node } as SuccessResponse & { node: ZoneNode },
    // The seeded node arrived with the view moments ago, so it counts as fresh.
    // Without this, every zone would treat its seed as stale and immediately
    // refetch on first paint — paying for the view response, then discarding it.
    // Refreshing invalidates the entry, which refetches whatever this says.
    staleTime: Infinity,
  })

  return query.data
}

/**
 * Returns a function that refreshes zones by discarding their cached data.
 *
 * Called with no arguments it refreshes every zone on the page. Called with a
 * resource, view and zone name it refreshes only that zone. They are separate
 * arguments because the control triggering a refresh usually sits outside the
 * zone it targets and has no node to pass.
 */
export function useZoneRefresh() {
  const queryClient = useQueryClient()

  return useCallback(
    (resource?: string, view?: string, zone?: string, args?: string[]) => {
      const key =
        resource && view && zone ? zoneKey(resource, view, zone, args) : ['backlit', 'zone']
      return queryClient.invalidateQueries({ queryKey: key })
    },
    [queryClient]
  )
}

/**
 * Fetches one lookup response for what the person has typed ([[0099]]). The
 * target is the address off the input's hint. The search query is debounced here, so
 * callers pass the input's live text and nothing else.
 *
 * The previous response stays up while the next one loads, so the list never
 * flashes empty between keystrokes. An empty search query is valid — a picker
 * opened before typing — but a closed picker asks nothing: pass `enabled`
 * false until it opens.
 */
export function useLookup(
  target: { resource: string; name: string },
  searchQuery: string,
  options?: { enabled?: boolean }
) {
  const { client } = useBacklit()
  const settled = useDebounced(searchQuery, 250)

  return useQuery({
    queryKey: ['backlit', 'lookup', target.resource, target.name, settled],
    queryFn: () => client.getLookup(target.resource, target.name, settled),
    placeholderData: keepPreviousData,
    enabled: options?.enabled ?? true,
  })
}

/**
 * Returns a function that applies an action response ([[0092]]). It shows each
 * notification, then does the one thing its response
 * kind asks of the screen.
 *
 * The notifications come first in every case, because a redirect takes the
 * screen away and the queue lives above it — a notification raised here is
 * still on the page that is landed on.
 *
 * There is only ever one response kind, so this is a choice and never an
 * order of operations: a handler that redirects cannot also have asked for a
 * refresh.
 *
 * Refreshing names zones by name alone. A zone name is unique within its view
 * and a page shows one view, so matching on the name is enough — and it means
 * an action can name a zone without knowing which view the person is looking
 * at, which it has no way to learn. Naming none refreshes everything the page
 * is built from, the view included, since a page with no zones would otherwise
 * refresh nothing.
 */
export function useActionResponse() {
  const { navigate } = useBacklit()
  const toast = useToastManager()
  const queryClient = useQueryClient()

  return useCallback(
    (response: Response) => {
      // Every response's notifications toast, whatever its kind: an error
      // response shows what it carries and nothing more ([[0107]]). The one
      // exception is `E_ACTION_NOT_FOUND` — the host builds that response in
      // its address judgement, so nothing could have attached a notification,
      // and an action has no region of its own to render a fallback in. For
      // that code the client creates the notification itself.
      const notifications =
        response.notifications ??
        (response.kind === 'error' && response.code === 'E_ACTION_NOT_FOUND'
          ? [{ text: 'The action does not exist.', tone: 'danger' as const }]
          : [])

      for (const notification of notifications) {
        toast.add({
          ...(notification.title !== undefined && { title: notification.title }),
          description: notification.text,
          ...(notification.tone !== undefined && { type: notification.tone }),
        })
      }

      if (response.kind === 'error') {
        // The form places `errors` next to its fields; nothing else is owed
        // to the screen.
        return
      }

      if (response.kind === 'redirect') {
        if (response.target.kind === 'url') {
          window.location.assign(response.target.url)
          return
        }

        navigate({
          resource: response.target.resource,
          view: response.target.view,
          ...(response.target.args !== undefined && { args: response.target.args }),
        })
        return
      }

      if (response.kind !== 'refresh') {
        return
      }

      const named = response.zones
      if (named === undefined || named.length === 0) {
        void queryClient.invalidateQueries({ queryKey: ['backlit'] })
        return
      }

      void queryClient.invalidateQueries({
        predicate: (query) => {
          const [, kind, , , zone] = query.queryKey as string[]
          return kind === 'zone' && zone !== undefined && named.includes(zone)
        },
      })
    },
    [navigate, toast, queryClient]
  )
}

/**
 * Reads the banner's current entries ([[0108]]): the ambient conditions the
 * shell's banner renders. The store lives on the context, so any source —
 * built-in, host, or extension — reports through `useBacklit().banner` and
 * every reader here re-renders.
 */
export function useBanner(): BannerEntry[] {
  const { banner } = useBacklit()

  return useSyncExternalStore(
    useCallback((listener) => banner.subscribe(listener), [banner]),
    () => banner.entries()
  )
}
