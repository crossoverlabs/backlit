/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Toaster, ToastProvider } from '@backlit/design-system'

import type {
  LinkComponent,
  NavigateFunction,
  SearchParamsAdapter,
  BacklitContextValue,
  BannerStoreContract,
  BacklitClientContract,
  BacklitClientExtension,
} from './types.ts'
import { BannerStore } from './banner.ts'
import { E_REQUEST_FAILED } from './errors.ts'
import { BacklitContext } from './context.ts'
import { SearchParamsSynchronizer } from './synchronizer.ts'
import { builtinIcons } from './icons/registry.ts'
import { builtinBlocks } from './blocks/registry.ts'
import { BuiltinMarkdown } from './primitives/markdown.tsx'
import { builtinCharts } from './charts/registry.tsx'
import {
  builtinDisplayPrimitives,
  builtinFilterControls,
  builtinInputPrimitives,
} from './primitives/registry.ts'

/**
 * Merges registries in the order they win, each one layered over the last.
 *
 * Entries arrive built-ins first, then whatever the extensions contribute in the
 * order they were installed, then the host's own — so an extension
 * replaces a built-in and the host replaces anything. An entry that was
 * never supplied is skipped rather than merged as an empty object.
 */
function layer<Registry extends object>(
  builtin: Registry,
  contributed: (Registry | undefined)[]
): Registry {
  return contributed.reduce<Registry>(
    (merged, next) => (next ? { ...merged, ...next } : merged),
    builtin
  )
}

/**
 * The two built-in banner sources ([[0108]]). Each one owns a key: it reports
 * when its condition starts and clears when the condition ends, so the banner
 * always shows current state. The wording is placeholder until the UI-states
 * rules are decided.
 *
 * Requests: a query that fails with `E_REQUEST_FAILED` produced no protocol
 * response — the server is down, or something that is not a Backlit host
 * answered — and any query that later succeeds proves the server reachable
 * again. Protocol responses never land here; they render at their producer
 * ([[0107]]).
 *
 * Connectivity: the browser's own `offline` and `online` events.
 */
function useBannerSources(banner: BannerStoreContract): void {
  const queryClient = useQueryClient()

  useEffect(() => {
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated') {
        return
      }

      const { state } = event.query
      if (state.status === 'error' && state.error instanceof E_REQUEST_FAILED) {
        banner.report({
          key: 'backlit/request-failed',
          tone: 'danger',
          text: 'The server cannot be reached.',
        })
      } else if (state.status === 'success') {
        banner.clear('backlit/request-failed')
      }
    })
  }, [queryClient, banner])

  useEffect(() => {
    const report = () =>
      banner.report({ key: 'backlit/offline', tone: 'warning', text: 'No internet connection.' })
    const clear = () => banner.clear('backlit/offline')

    // The page can load already offline, where no event will ever say so.
    if (!navigator.onLine) {
      report()
    }

    window.addEventListener('offline', report)
    window.addEventListener('online', clear)
    return () => {
      window.removeEventListener('offline', report)
      window.removeEventListener('online', clear)
    }
  }, [banner])
}

/**
 * Makes everything the renderer needs available to the components below it: the
 * client, the link, and the components used to render fields, nodes and icons.
 *
 * `extensions`, `primitives`, `blocks`, `charts`, `icons`, `markdown` and
 * `markdownPreview` are all optional. An extension brings registries of its
 * own, and the registry props are the host's, layered over the built-ins and
 * over every extension — so an application always has the last word on what
 * draws what. The markdown display and the markdown preview are each one
 * component, not a map, so the last one supplied wins outright ([[0165]]).
 * A preview that nobody supplies is the resolved display ([[0171]]).
 *
 * `client` and `link` are required and have no defaults. There is no sensible
 * guess for where to fetch from, and a link that did not navigate the
 * host's router would be worse than no link at all.
 */
export function BacklitProvider({
  client,
  locale,
  timeZone,
  link,
  navigate,
  searchParams,
  banner,
  extensions,
  primitives,
  blocks,
  charts,
  icons,
  markdown,
  markdownPreview,
  children,
}: Omit<Partial<BacklitContextValue>, 'searchParams' | 'synchronizer'> & {
  client: BacklitClientContract
  link: LinkComponent
  navigate: NavigateFunction
  searchParams: SearchParamsAdapter
  children: React.ReactNode
}): React.ReactElement {
  // The banner store is created here and lives for the provider's lifetime
  // ([[0108]]); a host that wants its own — a fake in tests — passes one in.
  const [bannerStore] = useState(() => new BannerStore())

  useBannerSources(banner ?? bannerStore)

  // The synchronizer is built here, never supplied: the reset rule is
  // protocol behavior and must be identical under every host ([[0126]]).
  // It captures the adapter's write half; the context gets the read half,
  // so every write goes through the synchronizer or not at all.
  const synchronizer = useMemo(
    () => new SearchParamsSynchronizer((next, dialog) => searchParams.write(next, dialog)),
    [searchParams]
  )

  const value = useMemo<BacklitContextValue>(() => {
    const installed: BacklitClientExtension[] = extensions ?? []
    const resolvedMarkdown =
      markdown ?? installed.findLast((e) => e.markdown !== undefined)?.markdown ?? BuiltinMarkdown

    return {
      client,
      locale,
      timeZone,
      link,
      navigate,
      searchParams: { useRead: (dialog) => searchParams.useRead(dialog) },
      synchronizer,
      banner: banner ?? bannerStore,
      extensions: installed,
      primitives: layer(
        { ...builtinDisplayPrimitives, ...builtinInputPrimitives, ...builtinFilterControls },
        [...installed.map((e) => e.primitives), primitives]
      ),
      blocks: layer(builtinBlocks, [...installed.map((e) => e.blocks), blocks]),
      charts: layer(builtinCharts, [...installed.map((e) => e.charts), charts]),
      icons: layer(builtinIcons, [...installed.map((e) => e.icons), icons]),
      markdown: resolvedMarkdown,
      markdownPreview:
        markdownPreview ??
        installed.findLast((e) => e.markdownPreview !== undefined)?.markdownPreview ??
        resolvedMarkdown,
    }
  }, [
    client,
    locale,
    timeZone,
    link,
    navigate,
    searchParams,
    synchronizer,
    banner,
    bannerStore,
    extensions,
    primitives,
    blocks,
    charts,
    icons,
    markdown,
    markdownPreview,
  ])

  // The notification queue sits outside the tree that raises them, so one survives
  // whatever raised it going away — a form that redirects still leaves its
  // "Customer created" on the screen it landed on ([[0092]]).
  return (
    <ToastProvider>
      <BacklitContext value={value}>
        {children}
        <Toaster />
      </BacklitContext>
    </ToastProvider>
  )
}
