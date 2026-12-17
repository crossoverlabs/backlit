import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type { BooleanField, TextField, ViewTargetAddress, ZoneNode } from '@usebacklit/protocol'

import {
  BacklitProvider,
  E_MISSING_BACKLIT_PROVIDER,
  E_MISSING_DATA_PROVIDER,
  useBacklit,
  useManifest,
  useRefresh,
  useView,
  useViewAddress,
  useZone,
  type BacklitContextValue,
  type ComponentRegistry,
  type ContentResult,
  type Defect,
  type DefectReporter,
  type FieldInputProps,
  type FieldValueProps,
  type IconRegistry,
  type ManifestResult,
  type RefreshTarget,
  type RequestError,
  type RequestState,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'

const router = createMemoryRouter('/')

test('accepts a router, an endpoint, components, icons, a defect reporter and children', () => {
  expectTypeOf<React.ComponentProps<typeof BacklitProvider>>().toEqualTypeOf<{
    router: RouterAdapterContract
    endpoint: string
    fetch?: typeof globalThis.fetch
    slowAfterMilliseconds?: number
    basePath?: string
    components?: ComponentRegistry
    icons?: IconRegistry
    onDefect?: DefectReporter
    children: React.ReactNode
  }>()
  expectTypeOf(BacklitProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('accepts the router, the endpoint and the children alone', () => {
  const element = (
    <BacklitProvider router={router} endpoint="/backlit">
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('accepts each provider prop', () => {
  function PaidBadge({ value }: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    return value === true ? 'Paid' : null
  }
  const icons: IconRegistry = { check: () => null }
  const report: DefectReporter = (defect: Defect) => {
    console.warn(defect.message)
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      fetch={async (input, init) => globalThis.fetch(input, init)}
      slowAfterMilliseconds={500}
      basePath="/admin"
      components={{ booleanSummary: PaidBadge }}
      icons={icons}
      onDefect={report}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a provider with no router', () => {
  // @ts-expect-error Backlit learns the location only through the router of the app
  const element = <BacklitProvider endpoint="/backlit">{null}</BacklitProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a provider with no endpoint', () => {
  // @ts-expect-error the hooks of the data need the prefix of the server routes
  const element = <BacklitProvider router={router}>{null}</BacklitProvider>
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a fetch that takes a number', () => {
  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      // @ts-expect-error fetch has the shape of the fetch of the platform
      fetch={(id: number) => Promise.resolve(new Response(String(id)))}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a string for slowAfterMilliseconds', () => {
  const element = (
    // @ts-expect-error slowAfterMilliseconds is a number of milliseconds
    <BacklitProvider router={router} endpoint="/backlit" slowAfterMilliseconds="3s">
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses basePath as a number', () => {
  const element = (
    // @ts-expect-error basePath is a path
    <BacklitProvider router={router} endpoint="/backlit" basePath={1}>
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('gives the hooks of the data of ui-core', () => {
  expectTypeOf(useManifest).toEqualTypeOf<() => ManifestResult>()
  expectTypeOf(useRefresh).toEqualTypeOf<() => (target?: RefreshTarget) => Promise<void>>()
  expectTypeOf(useView).toEqualTypeOf<(address: ViewTargetAddress | null) => ContentResult>()
  expectTypeOf(useZone).toEqualTypeOf<(node: ZoneNode) => ContentResult>()
  expectTypeOf(useViewAddress).toEqualTypeOf<() => ViewTargetAddress | null>()
})

test('useRefresh accepts no target, zones by ID, or a view address, and refuses other targets', () => {
  expectTypeOf<RefreshTarget>().toEqualTypeOf<ViewTargetAddress | { zones: string[] }>()
  const refresh = useRefresh()

  expectTypeOf(refresh()).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ zones: ['payments'] })).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ resource: 'customers', view: 'index' })).toEqualTypeOf<Promise<void>>()
  expectTypeOf(refresh({ resource: 'invoices', view: 'show', args: ['42'] })).toEqualTypeOf<
    Promise<void>
  >()

  // @ts-expect-error a refresh target is a view address or `{ zones }`, not a zone address
  void refresh({ resource: 'invoices', zone: 'payments' })
  // @ts-expect-error zones is an array of zone IDs
  void refresh({ zones: 'payments' })
  // @ts-expect-error a view target is an address object, not a path string
  void refresh('/invoices/show/42')
  // @ts-expect-error the view address is passed directly, without a `view` wrapper
  void refresh({ view: { resource: 'customers', view: 'index' } })
})

test('gives the state and the error of a request', () => {
  expectTypeOf<RequestState>().toEqualTypeOf<'loading' | 'refreshing' | 'ready' | 'error'>()
  expectTypeOf<RequestError>().toEqualTypeOf<{ status: number; message?: string }>()
  expectTypeOf<ManifestResult['state']>().toEqualTypeOf<RequestState>()
  expectTypeOf<ContentResult['error']>().toEqualTypeOf<RequestError | null>()
})

test('E_MISSING_DATA_PROVIDER is an error with a code', () => {
  expectTypeOf(new E_MISSING_DATA_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_DATA_PROVIDER().code).toEqualTypeOf<string>()
})

test('refuses a router with no blocker', () => {
  const { useBlocker: _useBlocker, ...partial } = router
  const element = (
    // @ts-expect-error a router adapter gives each of its five members
    <BacklitProvider router={partial} endpoint="/backlit">
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('requires children', () => {
  // @ts-expect-error the provider wraps the tree of the app
  const element = <BacklitProvider router={router} endpoint="/backlit" />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects the misspelled registry key booleanSumary', () => {
  function PaidBadge(_props: FieldValueProps<Extract<BooleanField, { role: 'summary' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      // @ts-expect-error 'booleanSumary' is not a key of the registry
      components={{ booleanSumary: PaidBadge }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a component for a different field kind', () => {
  function TextBadge(_props: FieldValueProps<Extract<TextField, { role: 'summary' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      components={{
        // @ts-expect-error a text component cannot draw a boolean
        booleanSummary: TextBadge,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a component for a different role', () => {
  function PaidToggle(_props: FieldInputProps<Extract<BooleanField, { role: 'input' }>>) {
    return null
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      components={{
        // @ts-expect-error an input component edits a value, and a summary component shows it
        booleanSummary: PaidToggle,
      }}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('rejects a reporter that takes a string', () => {
  const report = (message: string) => {
    console.warn(message)
  }

  const element = (
    <BacklitProvider
      router={router}
      endpoint="/backlit"
      // @ts-expect-error a reporter takes a defect, not a string
      onDefect={report}
    >
      {null}
    </BacklitProvider>
  )
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('exposes the registered components through useBacklit', () => {
  expectTypeOf(useBacklit).returns.toEqualTypeOf<BacklitContextValue>()
  expectTypeOf<BacklitContextValue>().toEqualTypeOf<{
    components: ComponentRegistry
  }>()
})

test('E_MISSING_BACKLIT_PROVIDER extends Error and has a string code', () => {
  expectTypeOf(new E_MISSING_BACKLIT_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_BACKLIT_PROVIDER().code).toEqualTypeOf<string>()
})
