import type React from 'react'
import { expectTypeOf, test } from 'vitest'
import type {
  BooleanField,
  Manifest,
  Slot,
  TextField,
  ViewTargetAddress,
  ZoneNode,
} from '@usebacklit/protocol'

import {
  BacklitProvider,
  E_MISSING_BACKLIT_PROVIDER,
  E_MISSING_DATA_PROVIDER,
  useBacklit,
  useManifest,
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
  type RequestError,
  type RequestState,
  type RouterAdapterContract,
} from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'

const router = createMemoryRouter('/')

test('takes the router, the server, the components, the icons and the reporter of the app, and its children', () => {
  expectTypeOf<React.ComponentProps<typeof BacklitProvider>>().toEqualTypeOf<{
    router: RouterAdapterContract
    endpoint: string
    fetch?: typeof globalThis.fetch
    slowAfter?: number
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

test('accepts each prop of the app', () => {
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
      slowAfter={500}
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

test('refuses slowAfter as a string', () => {
  const element = (
    // @ts-expect-error slowAfter is a number of milliseconds
    <BacklitProvider router={router} endpoint="/backlit" slowAfter="3s">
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
  expectTypeOf(useView).toEqualTypeOf<(address: ViewTargetAddress | null) => ContentResult>()
  expectTypeOf(useZone).toEqualTypeOf<(node: ZoneNode) => ContentResult>()
  expectTypeOf(useViewAddress).toEqualTypeOf<() => ViewTargetAddress | null>()
  expectTypeOf<ManifestResult>().toEqualTypeOf<{
    manifest: Manifest | null
    state: RequestState
    slow: boolean
    error: RequestError | null
  }>()
  expectTypeOf<ContentResult>().toEqualTypeOf<{
    content: Slot
    state: RequestState
    slow: boolean
    error: RequestError | null
  }>()
  expectTypeOf<RequestState>().toEqualTypeOf<'loading' | 'refreshing' | 'ready' | 'error'>()
  expectTypeOf<RequestError>().toEqualTypeOf<{ status: number; message?: string }>()
})

test('throws E_MISSING_DATA_PROVIDER with a code', () => {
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

test('refuses a provider with no children', () => {
  // @ts-expect-error the provider wraps the tree of the app
  const element = <BacklitProvider router={router} endpoint="/backlit" />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('refuses a key that is not a field component', () => {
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

test('refuses a component of another kind', () => {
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

test('refuses a component of another role', () => {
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

test('refuses a reporter that takes a string', () => {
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

test('gives the components through useBacklit', () => {
  expectTypeOf(useBacklit).returns.toEqualTypeOf<BacklitContextValue>()
  expectTypeOf<BacklitContextValue>().toEqualTypeOf<{
    components: ComponentRegistry
  }>()
})

test('throws E_MISSING_BACKLIT_PROVIDER with a code', () => {
  expectTypeOf(new E_MISSING_BACKLIT_PROVIDER()).toExtend<Error>()
  expectTypeOf(new E_MISSING_BACKLIT_PROVIDER().code).toEqualTypeOf<string>()
})
