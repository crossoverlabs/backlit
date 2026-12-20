import type { Manifest, Slot, ViewTargetAddress, ZoneNode } from '@usebacklit/protocol'
import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DataProvider,
  type E_MISSING_DATA_PROVIDER,
  useHomePath,
  useManifest,
  useNavigation,
  useIsBacklitBusy,
  useRefresh,
  useRequestState,
  useView,
  useViewAddress,
  useZone,
  ViewScope,
  ZoneScope,
  type ContentResult,
  type DataProviderProps,
  type ManifestResult,
  type NavigationEntry,
  type RefreshTarget,
  type RequestError,
  type RequestState,
  type ShellNavigationEntry,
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

test('useView and useZone give the content, the state and the error', () => {
  expectTypeOf(useView).returns.toEqualTypeOf<ContentResult>()
  expectTypeOf(useZone).returns.toEqualTypeOf<ContentResult>()
  expectTypeOf<ContentResult>().toEqualTypeOf<{
    content: Slot
    state: RequestState
    error: RequestError | null
  }>()
})

test('useView takes a view address or null', () => {
  expectTypeOf(useView).parameters.toEqualTypeOf<[address: ViewTargetAddress | null]>()
})

test('useView refuses the address of a zone', () => {
  // @ts-expect-error a view address has `view`, not `zone`
  useView({ resource: 'invoices', zone: 'payments' })
})

test('useZone takes a zone node', () => {
  expectTypeOf(useZone).parameters.toEqualTypeOf<[node: ZoneNode]>()
})

test('useZone refuses a zone address in place of its node', () => {
  // @ts-expect-error a zone takes its node, with its ID and its inline content
  useZone({ resource: 'invoices', zone: 'payments' })
})

test('ViewScope takes state and children', () => {
  expectTypeOf<React.ComponentProps<typeof ViewScope>>().toEqualTypeOf<{
    state: RequestState
    children: React.ReactNode
  }>()
  expectTypeOf(ViewScope).returns.toEqualTypeOf<React.ReactElement>()
})

test('ZoneScope takes id, optional state, and children', () => {
  expectTypeOf<React.ComponentProps<typeof ZoneScope>>().toEqualTypeOf<{
    id: string
    state?: RequestState
    children: React.ReactNode
  }>()
  expectTypeOf(ZoneScope).returns.toEqualTypeOf<React.ReactElement>()
})

test('useRequestState returns RequestState', () => {
  expectTypeOf(useRequestState).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRequestState).returns.toEqualTypeOf<RequestState>()
})

test('ZoneScope refuses a missing id', () => {
  // @ts-expect-error ZoneScope requires the parent zone ID
  ;<ZoneScope>{null}</ZoneScope>
})

test('useViewAddress gives a view address or null', () => {
  expectTypeOf(useViewAddress).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useViewAddress).returns.toEqualTypeOf<ViewTargetAddress | null>()
})

test('E_MISSING_DATA_PROVIDER is an error with a code', () => {
  expectTypeOf<InstanceType<typeof E_MISSING_DATA_PROVIDER>>().toExtend<Error & { code: string }>()
})

test('useRefresh gives a function that takes an optional refresh target and returns a promise', () => {
  expectTypeOf(useRefresh).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRefresh).returns.toEqualTypeOf<(target?: RefreshTarget) => Promise<void>>()
  expectTypeOf<RefreshTarget>().toEqualTypeOf<ViewTargetAddress | { zones: string[] }>()
})

test('useRefresh accepts no target, zones by ID, or a view address', () => {
  const refresh = useRefresh()
  expectTypeOf(refresh()).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ zones: ['zone-1'] })).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ resource: 'customers', view: 'index' })).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ resource: 'invoices', view: 'show', args: ['42'] })).toEqualTypeOf<
    Promise<void>
  >()
})

test('useRefresh refuses a zone address', () => {
  const refresh = useRefresh()
  // @ts-expect-error a refresh target is a view address or `{ zones }`, not a zone address
  void refresh({ resource: 'invoices', zone: 'payments' })
})

test('useRefresh refuses zones as a string', () => {
  const refresh = useRefresh()
  // @ts-expect-error zones is an array of zone IDs
  void refresh({ zones: 'zone-1' })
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
