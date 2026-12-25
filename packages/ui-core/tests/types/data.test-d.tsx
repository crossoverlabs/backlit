import type {
  EmbedNode,
  Manifest,
  RawStateRecord,
  Slot,
  ViewAddress,
  ZoneAddress,
  ZoneNode,
} from '@usebacklit/protocol'
import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DataProvider,
  type E_MISSING_DATA_PROVIDER,
  useCurrentZone,
  useHomePath,
  useIsBacklitBusy,
  useManifest,
  useNavigation,
  useRefresh,
  useRequestState,
  useView,
  useViewAddress,
  useZone,
  ViewScope,
  ZoneScope,
  type ContentResult,
  type CurrentZone,
  type DataProviderProps,
  type ManifestResult,
  type NavigationEntry,
  type RefreshTarget,
  type RequestError,
  type RequestState,
  type ShellNavigationEntry,
  type ZoneResult,
} from '../../src/main.ts'

test('a request state is "loading", "refreshing", "ready" or "error"', () => {
  expectTypeOf<RequestState>().toEqualTypeOf<'loading' | 'refreshing' | 'ready' | 'error'>()
})

test('a request error has a status and an optional message', () => {
  expectTypeOf<RequestError>().toEqualTypeOf<{ status: number; message?: string }>()
})

test('DataProvider requires endpoint and fetch', () => {
  expectTypeOf<DataProviderProps>().toEqualTypeOf<{
    endpoint: string
    fetch: typeof globalThis.fetch
    children: React.ReactNode
  }>()
  expectTypeOf(DataProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('DataProvider refuses no endpoint', () => {
  // @ts-expect-error the endpoint is required
  ;<DataProvider fetch={globalThis.fetch}>{null}</DataProvider>
})

test('DataProvider refuses no fetch', () => {
  // @ts-expect-error the fetch is required
  ;<DataProvider endpoint="/backlit">{null}</DataProvider>
})

test('useHomePath takes no arguments and returns a string', () => {
  expectTypeOf(useHomePath).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useHomePath).returns.toEqualTypeOf<string>()
  function useCheck() {
    // @ts-expect-error useHomePath takes no arguments
    return useHomePath('/admin')
  }
  expectTypeOf(useCheck).returns.toEqualTypeOf<string>()
})

test('useManifest gives the manifest or null, the state and the error', () => {
  expectTypeOf(useManifest).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useManifest).returns.toEqualTypeOf<ManifestResult>()
  expectTypeOf<ManifestResult>().toEqualTypeOf<{
    manifest: Manifest | null
    state: RequestState
    error: RequestError | null
  }>()
})

test('useView gives the content, the state, the error, and requestEmbedStates', () => {
  expectTypeOf(useView).returns.toEqualTypeOf<ContentResult>()
  expectTypeOf<ContentResult>().toEqualTypeOf<{
    content: Slot
    state: RequestState
    error: RequestError | null
    requestEmbedStates: Readonly<Record<string, RawStateRecord>> | null
  }>()
})

test('useZone gives the embed id, the content, the state, the error, and requestEmbedStates', () => {
  expectTypeOf(useZone).returns.toEqualTypeOf<ZoneResult>()
  expectTypeOf<ZoneResult>().toEqualTypeOf<{
    id: string
    content: Slot
    state: RequestState
    error: RequestError | null
    requestEmbedStates: Readonly<Record<string, RawStateRecord>> | null
  }>()
})

test('useView takes a view address or null', () => {
  expectTypeOf(useView).parameters.toEqualTypeOf<[address: ViewAddress | null]>()
})

test('useView refuses the address of a zone', () => {
  // @ts-expect-error a view address has `view`, not `zone`
  useView({ resource: 'invoices', zone: 'payments' })
})

test('useZone takes an embed node', () => {
  expectTypeOf(useZone).parameters.toEqualTypeOf<[node: EmbedNode]>()
})

test('useZone refuses a zone address in place of an embed node', () => {
  // @ts-expect-error useZone takes an embed node, with its id and wrapped zone node
  useZone({ resource: 'invoices', zone: 'payments' })
})

test('useZone refuses a bare zone node in place of an embed node', () => {
  const zone: ZoneNode = {
    kind: 'zone',
    address: { resource: 'invoices', zone: 'payments' },
    slots: { content: [] },
  }
  // @ts-expect-error useZone takes an EmbedNode carrying the embed id and ZoneNode
  useZone(zone)
})

test('ViewScope takes state, optional requestEmbedStates, and children', () => {
  expectTypeOf<React.ComponentProps<typeof ViewScope>>().toEqualTypeOf<{
    state: RequestState
    requestEmbedStates?: Readonly<Record<string, RawStateRecord>> | null
    children: React.ReactNode
  }>()
  expectTypeOf(ViewScope).returns.toEqualTypeOf<React.ReactElement>()
})

test('ZoneScope takes id, address, optional state, optional requestEmbedStates, and children', () => {
  expectTypeOf<React.ComponentProps<typeof ZoneScope>>().toEqualTypeOf<{
    id: string
    address: ZoneAddress
    state?: RequestState
    requestEmbedStates?: Readonly<Record<string, RawStateRecord>> | null
    children: React.ReactNode
  }>()
  expectTypeOf(ZoneScope).returns.toEqualTypeOf<React.ReactElement>()
})

test('useRequestState returns RequestState', () => {
  expectTypeOf(useRequestState).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRequestState).returns.toEqualTypeOf<RequestState>()
})

test('useCurrentZone returns CurrentZone or null', () => {
  expectTypeOf(useCurrentZone).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useCurrentZone).returns.toEqualTypeOf<CurrentZone | null>()
  expectTypeOf<CurrentZone>().toEqualTypeOf<{
    id: string
    address: ZoneAddress
  }>()
})

test('useCurrentZone refuses arguments', () => {
  // @ts-expect-error useCurrentZone takes no arguments
  useCurrentZone('zone-1')
})

test('ZoneScope refuses a missing id', () => {
  // @ts-expect-error ZoneScope requires the parent zone ID
  ;<ZoneScope address={{ resource: 'invoices', zone: 'payments' }}>{null}</ZoneScope>
})

test('ZoneScope refuses a missing address', () => {
  // @ts-expect-error ZoneScope requires the parent zone address
  ;<ZoneScope id="zone-1">{null}</ZoneScope>
})

test('useViewAddress gives a view address or null', () => {
  expectTypeOf(useViewAddress).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useViewAddress).returns.toEqualTypeOf<ViewAddress | null>()
})

test('E_MISSING_DATA_PROVIDER is an error with a code', () => {
  expectTypeOf<InstanceType<typeof E_MISSING_DATA_PROVIDER>>().toExtend<Error & { code: string }>()
})

test('useRefresh gives a function that takes an optional refresh target and returns a promise', () => {
  expectTypeOf(useRefresh).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRefresh).returns.toEqualTypeOf<(target?: RefreshTarget) => Promise<void>>()
  expectTypeOf<RefreshTarget>().toEqualTypeOf<
    ViewAddress | { zoneId: string } | { zones: ZoneAddress[] }
  >()
})

test('useRefresh accepts no target, zoneId, zone addresses, or a view address', () => {
  const refresh = useRefresh()
  expectTypeOf(refresh()).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ zoneId: 'zone-1' })).toEqualTypeOf<Promise<void>>()
  expectTypeOf(
    refresh({ zones: [{ resource: 'invoices', zone: 'payments', args: ['42'] }] })
  ).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ zones: [{ resource: 'invoices', zone: 'payments' }] })).toEqualTypeOf<
    Promise<void>
  >()
  expectTypeOf(refresh({ resource: 'customers', view: 'index' })).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ resource: 'invoices', view: 'show', args: ['42'] })).toEqualTypeOf<
    Promise<void>
  >()
})

test('useRefresh refuses a raw zone address', () => {
  const refresh = useRefresh()
  // @ts-expect-error a refresh target is a view address, `{ zoneId }`, or `{ zones }`, not a raw zone address
  void refresh({ resource: 'invoices', zone: 'payments' })
})

test('useRefresh refuses zones as an array of strings', () => {
  const refresh = useRefresh()
  // @ts-expect-error zones is an array of zone addresses, not string IDs
  void refresh({ zones: ['zone-1'] })
})

test('useRefresh refuses zones as a string', () => {
  const refresh = useRefresh()
  // @ts-expect-error zones is an array of zone addresses
  void refresh({ zones: 'zone-1' })
})

test('useRefresh refuses a non-string zoneId', () => {
  const refresh = useRefresh()
  // @ts-expect-error zoneId must be a string
  void refresh({ zoneId: 42 })
})

test('useRefresh refuses a path string', () => {
  const refresh = useRefresh()
  // @ts-expect-error a view target is an address object, not a path string
  void refresh('/invoices/show/42')
})

test('useRefresh refuses a wrapped view key', () => {
  const refresh = useRefresh()
  // @ts-expect-error the view address is passed directly, without a `view` wrapper
  void refresh({ view: { resource: 'customers', view: 'index' } })
})

test('NavigationEntry has label and to, and ShellNavigationEntry adds active', () => {
  expectTypeOf<NavigationEntry>().toEqualTypeOf<{ label: string; to: string }>()
  expectTypeOf<ShellNavigationEntry>().toEqualTypeOf<{
    label: string
    to: string
    active: boolean
  }>()
})

test('useNavigation takes an optional transform of NavigationEntry[] and returns ShellNavigationEntry[]', () => {
  expectTypeOf(useNavigation).toEqualTypeOf<
    (
      transformNavigation?: (entries: NavigationEntry[]) => NavigationEntry[]
    ) => ShellNavigationEntry[]
  >()
  expectTypeOf(useNavigation()).toEqualTypeOf<ShellNavigationEntry[]>()
  expectTypeOf(
    useNavigation((entries) => [...entries, { label: 'Reports', to: '/reports' }])
  ).toEqualTypeOf<ShellNavigationEntry[]>()
})

test('useNavigation refuses a static array in place of a function', () => {
  // @ts-expect-error navigation is a function that transforms the manifest entries
  useNavigation([{ label: 'Reports', to: '/reports' }])
})

test('useNavigation refuses a function that returns entries missing to', () => {
  // @ts-expect-error each navigation entry needs both label and to
  useNavigation((entries) => [...entries, { label: 'Reports' }])
})

test('useIsBacklitBusy takes no arguments and returns a boolean', () => {
  expectTypeOf(useIsBacklitBusy).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useIsBacklitBusy).returns.toEqualTypeOf<boolean>()
})

test('useIsBacklitBusy refuses arguments', () => {
  // @ts-expect-error useIsBacklitBusy takes no arguments
  useIsBacklitBusy('manifest')
})
