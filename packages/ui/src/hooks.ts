/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { get, useFormContext, useWatch } from 'react-hook-form'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useToastManager } from '@backlit/shadcn-design-system'
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type Query,
  type QueryClient,
} from '@tanstack/react-query'
import type {
  Condition,
  FormActionAddress,
  LookupTarget,
  Response,
  SearchValues,
  SuccessResponse,
  ZoneNode,
} from '@backlit/contract'

import { E_MISSING_FORM, E_MISSING_NODE } from './errors.ts'
import { useBacklit, useDialogClose, useDialogIndex, useSurface } from './context.ts'
import { reportExtensionParity } from './utils.ts'
import { collectConditionPaths, evaluateCondition } from './conditions.ts'
import type {
  BannerEntry,
  SearchParams,
  StateControl,
  SearchParamsSynchronizerContract,
} from './types.ts'

/**
 * Answers with the value after it stops changing for `delay` milliseconds.
 *
 * A search that asks the server on every keystroke asks too often. The
 * settled value is the one the query reads.
 *
 * The design system held this hook before. It draws nothing, so it belongs
 * with the code that asks, not with the code that draws.
 */
function useDebounced<Value>(value: Value, delay: number): Value {
  const [settled, setSettled] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])

  return settled
}

/**
 * Reads the page's search state through the host's adapter. The URL is the
 * single store for filter state, and this is the one way the client reads
 * it; the adapter's own hook re-renders every reader on every change.
 */
export function useSearchParams(): SearchParams {
  const { searchParams } = useBacklit()
  const dialog = useDialogIndex()

  return searchParams.useRead(dialog)
}

/**
 * Registers one state control with the synchronizer for as long as it is
 * mounted, and returns the synchronizer — the one door for state writes
 * ([[0126]]). A control passes its node member whole: the member carries
 * the keyword, the zone and the result flags, and that registration is how
 * a write from another control knows to reset this one. An `undefined`
 * control registers nothing — a table without the member still calls the
 * hook, since a hook cannot be conditional.
 */
export function useStateControl(
  control: StateControl | undefined
): SearchParamsSynchronizerContract {
  const { synchronizer } = useBacklit()

  useEffect(() => {
    if (control === undefined) {
      return
    }

    return synchronizer.register(control)
    // The registration answers to the member's own values, not to the identity
    // of the node, which is a new object on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    synchronizer,
    control?.keyword,
    control?.zone,
    control?.definesResult,
    control?.dependsOnResult,
  ])

  return synchronizer
}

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
 * The view scope's values ([[0124]]): each keyword group's scalar entries,
 * under the keyword, plus every unknown root scalar. A zone's sub-object is
 * left out — a zone change fetches only that zone.
 */
function rootValues(search: SearchParams): Record<string, string | string[] | SearchValues> {
  const values: Record<string, string | string[] | SearchValues> = {}

  for (const [keyword, group] of Object.entries(search)) {
    if (typeof group === 'string' || Array.isArray(group)) {
      values[keyword] = group
      continue
    }

    const scalars: SearchValues = {}
    for (const [field, value] of Object.entries(group)) {
      if (typeof value === 'string' || Array.isArray(value)) {
        scalars[field] = value
      }
    }

    values[keyword] = scalars
  }

  return values
}

/**
 * One zone's values ([[0124]]): each keyword group's sub-object under the
 * zone's name, kept under the keyword. An absent one reads as an empty one.
 */
function zoneValues(search: SearchParams, zone: string): Record<string, SearchValues> {
  const values: Record<string, SearchValues> = {}

  for (const [keyword, group] of Object.entries(search)) {
    if (typeof group === 'string' || Array.isArray(group)) {
      continue
    }

    const scoped = group[zone]
    if (typeof scoped === 'object' && !Array.isArray(scoped)) {
      values[keyword] = scoped
    }
  }

  return values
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
 * Answers with the response, and fails if a success response carries no node.
 *
 * The protocol promises that a view request answers with a view node and a
 * zone request with a zone node ([[0100]]), and the client's types state that
 * promise. Only the server can keep it, and the compiler cannot check a
 * server. So it is checked once, here at the request, and every component
 * below reads the node as the type declares it.
 */
async function requireNode<Answer extends { kind: string }>(
  answer: Promise<Answer>,
  asked: string
): Promise<Answer> {
  const response = await answer

  // The node is read through the wire's own shape, where it is optional. The
  // client's type has it already narrowed, which is the promise being checked.
  if (response.kind === 'success' && (response as { node?: unknown }).node === undefined) {
    throw new E_MISSING_NODE([asked])
  }

  return response
}

/**
 * Fetches one view by its address. Data is the protocol response as it came
 * ([[0107]]): a success response that contains the view node, a redirect, or
 * an error response the page renders its fallback from. A fetch that produces
 * no protocol response throws.
 *
 * Previous data is kept only while the address stays the same — a root
 * filter change shows the current content until the new response arrives.
 * Across a change of address it is deliberately dropped: every address is a
 * different view, so the page drops to its loading state rather than showing
 * the last view's content under the new one's name.
 */
export function useView(resource: string, view: string, args?: string[]) {
  const { client } = useBacklit()
  const search = useSearchParams()
  const mode = useSurface()

  return useQuery({
    // The args are part of the key, so two records of one view are two
    // entries rather than one that keeps being replaced ([[0094]]). The root
    // values are part of it too: a root change is a new ask for the whole
    // view. A zone's group is not — a zone change fetches only that zone.
    // The surface is part of it last: the same view asked for a page and for
    // a dialog are two answers, since the server answers for the surface.
    queryKey: ['backlit', 'view', resource, view, ...(args ?? []), rootValues(search), mode],
    queryFn: () =>
      requireNode(
        mode === 'page'
          ? client.getView(resource, view, args, search)
          : client.getView(resource, view, args, search, { mode }),
        'view'
      ),
    placeholderData: (previous, previousQuery) => {
      const address = JSON.stringify(['backlit', 'view', resource, view, ...(args ?? [])])
      const previousAddress = JSON.stringify(previousQuery?.queryKey.slice(0, -2) ?? [])

      return address === previousAddress ? previous : undefined
    },
  })
}

/**
 * Holds the current content of one zone. It refetches just this zone when
 * the zone is refreshed, and when the zone's own search values change. It
 * returns the query, the same as `useView`, and the zone block reads the
 * response, the failure, and the pending state ([[0186]]) from it.
 *
 * The node passed in already came down with the view, so it seeds the cache
 * and the first render costs no request. The seed is written once, on
 * mount, under the key of the values it was produced under — a later change
 * of values is a different ask, and it fetches instead of reusing the seed,
 * showing the previous content while the fetch runs. A refetched view brings
 * fresh zone content in a new node, and one guarded effect writes it over
 * whatever this zone last cached.
 *
 * The seed is wrapped back into the success response it arrived under, so
 * the cache holds protocol responses and nothing else. A zone node carries
 * its own address, so nothing else has to be passed alongside it.
 */
export function useZone(node: ZoneNode) {
  const { client } = useBacklit()
  const queryClient = useQueryClient()
  const search = useSearchParams()
  const mode = useSurface()

  const key = [
    ...zoneKey(node.resource, node.view, node.name, node.args),
    zoneValues(search, node.name),
  ]
  const seed = { kind: 'success', status: 200, node } as SuccessResponse & { node: ZoneNode }

  // The write must land before the query below reads, which is why it happens
  // during the render and not in an effect: an effect runs after the render,
  // and the query would fetch what the view already paid for.
  //
  // It runs on the first render and on each render where the node changed
  // ([[0187]]): a refetched view brings fresh content for the same zone, and
  // a view whose content list changed can put a different zone at this
  // position. On every other render the node is the one already written, and
  // the cache is left alone, so a newer refresh is not overwritten with it.
  // The guard is the node's identity and not the key: a change of the zone's
  // own values is a new ask for which the node in hand is not the answer.
  //
  // The node last written is state and not a ref, because a ref cannot be
  // read during a render. Setting state during a render is how React adjusts
  // state to a new prop: it renders again at once with the new value.
  const [written, setWritten] = useState<ZoneNode | null>(null)
  if (written !== node) {
    setWritten(node)
    queryClient.setQueryData(key, seed)
  }

  return useQuery({
    queryKey: key,
    queryFn: () =>
      requireNode(
        mode === 'page'
          ? client.getZone(node.resource, node.view, node.name, node.args, search)
          : client.getZone(node.resource, node.view, node.name, node.args, search, { mode }),
        'zone'
      ),
    // The seeded node arrived with the view moments ago, so it counts as
    // fresh. Refreshing invalidates the entry, which refetches it.
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  })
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
 * Reads the args a lookup target takes off the form ([[0154]]). A path arg
 * names a field on the same record as the input, so it is read under the
 * input's own prefix: `country` beside `state`, `shipping.country` beside
 * `shipping.state`, `lines.2.country` beside `lines.2.state`. A literal is
 * sent as it is. Every value becomes a string, the way a view arg does.
 *
 * The result is `undefined` until every path arg holds a value: a lookup
 * with an unfilled arg is not asked. The read is settled the way a search
 * query is, so a person typing into a text arg does not fire a request per
 * keystroke.
 */
export function useLookupArgs(name: string, target: LookupTarget): string[] | undefined {
  const { control } = useFormContext()
  const prefix = name.slice(0, name.lastIndexOf('.') + 1)
  const args = target.args ?? []
  const paths = useMemo(
    () => args.flatMap((arg) => ('path' in arg ? [`${prefix}${arg.path}`] : [])),
    // The args are fixed per node, so the paths only change with the prefix.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefix, target]
  )
  // The form types a watched value as `any`. An arg travels in the address of
  // the lookup, so it is read as the scalar it has to be.
  const values = useWatch({ control, name: paths }) as (string | number | boolean | null)[]
  const settled = useDebounced(values, 250)

  return useMemo(() => {
    let at = 0
    const resolved: string[] = []

    for (const arg of args) {
      if ('value' in arg) {
        resolved.push(String(arg.value))
        continue
      }

      const value = settled[at]
      at += 1

      if (value === undefined || value === null || value === '') {
        return undefined
      }

      resolved.push(String(value))
    }

    return resolved
    // The args are fixed per node; only the watched values move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, target])
}

/**
 * Fetches one lookup response for what the person has typed and the args the
 * lookup's params take ([[0099]], [[0154]]). The target is the address from
 * the input variant. The search query is debounced here, so callers pass the
 * input's live text and nothing else. The args are part of the key, so a
 * change to one is a new request.
 *
 * The previous response stays up while the next one loads, so the list never
 * flashes empty between keystrokes. An empty search query is valid — a picker
 * opened before typing — but a closed picker asks nothing: pass `enabled`
 * false until it opens.
 */
export function useLookup(
  target: { resource: string; name: string },
  searchQuery: string,
  options?: { args?: string[] | undefined; enabled?: boolean }
) {
  const { client } = useBacklit()
  const settled = useDebounced(searchQuery, 250)
  const mode = useSurface()
  const args = options?.args ?? []

  return useQuery({
    queryKey: ['backlit', 'lookup', target.resource, target.name, args, settled],
    queryFn: () =>
      mode === 'page'
        ? client.getLookup(target.resource, target.name, settled, args)
        : client.getLookup(target.resource, target.name, settled, args, { mode }),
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
 * refresh. A redirect still drops the cached data ([[0188]]), because the
 * action ran and the data changed. The refresh kinds say where a refetch
 * goes; the drop is for every kind that follows an action that ran.
 *
 * Refreshing names zones by name alone. A zone name is unique within its view
 * and a page shows one view, so matching on the name is enough — and it means
 * an action can name a zone without knowing which view the person is looking
 * at, which it has no way to learn. Naming none refreshes everything the page
 * is built from, the view included, since a page with no zones would otherwise
 * refresh nothing.
 *
 * Inside a dialog the same kinds read for the surface: a success or a
 * refresh means the dialog's work is done — it closes, and everything
 * refetches so the page under it shows the result. A redirect passes
 * through unchanged: the navigation is a location change, and the dialog
 * lives in the location's state, so it closes by itself.
 */
/**
 * Whether a query shows data: a view, a zone, or a lookup. The manifest
 * describes the app, and no data action changes it, so an action leaves it
 * alone.
 */
function showsData(query: Query): boolean {
  return query.queryKey[1] !== 'manifest'
}

/**
 * Drops what the cache holds for the queries an action changed. The ones on
 * screen refetch. The ones that are not on screen are removed, not marked
 * stale: a stale entry is shown first and refetched after, and a person who
 * opens that page would see the data from before the action, then a change
 * to the data from after it. With no entry, the page shows its placeholder
 * as pending ([[0186]]) and then the fresh response.
 */
function dropStaleData(queryClient: QueryClient, predicate: (query: Query) => boolean = showsData) {
  queryClient.removeQueries({ queryKey: ['backlit'], type: 'inactive', predicate })
  void queryClient.invalidateQueries({ queryKey: ['backlit'], type: 'active', predicate })
}

export function useActionResponse() {
  const { navigate } = useBacklit()
  const surface = useSurface()
  const closeDialog = useDialogClose()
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

        // The action ran before the redirect, so the data changed ([[0188]]).
        // The destination is fetched fresh when it is a new key, and refetched
        // when it is the page under a dialog, which stays on screen.
        dropStaleData(queryClient)
        navigate({
          resource: response.target.resource,
          view: response.target.view,
          ...(response.target.args !== undefined && { args: response.target.args }),
        })
        return
      }

      if (surface !== 'page') {
        // Success and refresh both close the dialog; the refetch under it is
        // total, since the dialog cannot know which parts of the page its
        // work changed.
        closeDialog()
        dropStaleData(queryClient)
        return
      }

      if (response.kind !== 'refresh') {
        return
      }

      const named = response.zones
      if (named === undefined || named.length === 0) {
        dropStaleData(queryClient)
        return
      }

      dropStaleData(queryClient, (query) => {
        const [, kind, , , zone] = query.queryKey as string[]
        return kind === 'zone' && zone !== undefined && named.includes(zone)
      })
    },
    [navigate, closeDialog, surface, toast, queryClient]
  )
}

/** Runs one action request and applies the response to the current surface. */
export function useActionSubmission() {
  const { client } = useBacklit()
  const mode = useSurface()
  const applyResponse = useActionResponse()

  return useCallback(
    async (target: FormActionAddress, payload: Record<string, unknown>): Promise<Response> => {
      const response =
        mode === 'page'
          ? await client.runAction(target.resource, target.action, payload, target.args)
          : await client.runAction(target.resource, target.action, payload, target.args, { mode })

      applyResponse(response)
      return response
    },
    [applyResponse, client, mode]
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
    () => banner.list()
  )
}

/**
 * Reads the current values of the nearest form ([[0171]]): the data as the
 * store holds it right now, re-read on every change. A host's markdown
 * preview calls this to draw the other fields around the source, such as the
 * subject of an email above its body.
 *
 * The hook is exported so the host does not import react-hook-form itself.
 * A second copy of that package would carry a second context, and the host's
 * read would see no form. Outside a form it throws: Backlit renders the
 * preview inside the form only, so there is no case to degrade for.
 */
export function useFormValues(): Record<string, unknown> {
  const form = useFormContext() as ReturnType<typeof useFormContext> | null

  if (form === null) {
    throw new E_MISSING_FORM()
  }

  return useWatch({ control: form.control })
}

/**
 * Evaluates a condition ([[0149]]) against the nearest form's store and keeps
 * the result current. `compute` turns each change into the Boolean, so the
 * caller re-renders only when the result changes ([[0152]]).
 *
 * At the top of a form it subscribes to the paths the condition reads and to
 * nothing else. Inside a repeater row — `row` is the row's form path,
 * `lines.2` — it subscribes to the row object and evaluates the condition
 * against that object, since a row condition's paths are relative to the row
 * ([[0147]]). Either way the reader hands the evaluator the values as the
 * store holds them.
 *
 * The store is react-hook-form's: a concealed control has left it and reads
 * as `undefined`, and a value with no control never entered it.
 */
export function useCondition(condition: Condition, row?: string): boolean {
  const { control } = useFormContext()
  const paths = useMemo(() => collectConditionPaths(condition), [condition])

  return useWatch({
    control,
    name: row === undefined ? paths : [row],
    compute: (values: unknown[]) =>
      row === undefined
        ? evaluateCondition(condition, (path) => values[paths.indexOf(path)])
        : evaluateCondition(condition, (path) => get(values[0], path) as unknown),
  })
}
