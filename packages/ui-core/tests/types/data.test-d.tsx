import type { Manifest, Slot, ViewTargetAddress, ZoneNode } from '@usebacklit/protocol'
import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  DataProvider,
  type E_MISSING_DATA_PROVIDER,
  useManifest,
  useView,
  useViewAddress,
  useZone,
  type ContentResult,
  type DataProviderProps,
  type ManifestResult,
  type RequestError,
  type RequestState,
} from '../../src/main.ts'

test('a request state is "loading", "refreshing", "ready" or "error"', () => {
  expectTypeOf<RequestState>().toEqualTypeOf<'loading' | 'refreshing' | 'ready' | 'error'>()
})

test('a request error has a status and an optional message', () => {
  expectTypeOf<RequestError>().toEqualTypeOf<{ status: number; message?: string }>()
})

test('DataProvider takes endpoint and fetch, and an optional slowAfter and basePath', () => {
  expectTypeOf<DataProviderProps>().toEqualTypeOf<{
    endpoint: string
    fetch: typeof globalThis.fetch
    slowAfter?: number
    basePath?: string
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

test('DataProvider refuses slowAfter as a string', () => {
  // @ts-expect-error slowAfter is a number of milliseconds
  ;<DataProvider endpoint="/backlit" fetch={globalThis.fetch} slowAfter="3s">
    {null}
  </DataProvider>
})

test('useManifest gives the manifest or null, the state, slow and the error', () => {
  expectTypeOf(useManifest).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useManifest).returns.toEqualTypeOf<ManifestResult>()
  expectTypeOf<ManifestResult>().toEqualTypeOf<{
    manifest: Manifest | null
    state: RequestState
    slow: boolean
    error: RequestError | null
  }>()
})

test('useView and useZone give the content, the state, slow and the error', () => {
  expectTypeOf(useView).returns.toEqualTypeOf<ContentResult>()
  expectTypeOf(useZone).returns.toEqualTypeOf<ContentResult>()
  expectTypeOf<ContentResult>().toEqualTypeOf<{
    content: Slot
    state: RequestState
    slow: boolean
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

test('useViewAddress gives a view address or null', () => {
  expectTypeOf(useViewAddress).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useViewAddress).returns.toEqualTypeOf<ViewTargetAddress | null>()
})

test('E_MISSING_DATA_PROVIDER is an error with a code', () => {
  expectTypeOf<InstanceType<typeof E_MISSING_DATA_PROVIDER>>().toExtend<Error & { code: string }>()
})
