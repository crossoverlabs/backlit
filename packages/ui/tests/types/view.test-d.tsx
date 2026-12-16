import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import { BacklitView, useViewState, useZoneState, type RequestState } from '../../src/main.ts'

test('BacklitView takes no props and returns a React element', () => {
  expectTypeOf(BacklitView).parameters.toEqualTypeOf<[]>()
  expectTypeOf(BacklitView).returns.toEqualTypeOf<React.ReactElement>()
  const element = <BacklitView />
  expectTypeOf(element).toEqualTypeOf<React.JSX.Element>()
})

test('BacklitView refuses unexpected props', () => {
  // @ts-expect-error BacklitView reads the current view from the router and takes no props
  ;<BacklitView title="Invoices" />
})

test('useViewState takes no arguments and returns RequestState', () => {
  expectTypeOf(useViewState).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useViewState).returns.toEqualTypeOf<RequestState>()
})

test('useViewState refuses arguments', () => {
  // @ts-expect-error useViewState takes no arguments
  useViewState('invoices')
})

test('useZoneState takes no arguments and returns RequestState or null', () => {
  expectTypeOf(useZoneState).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useZoneState).returns.toEqualTypeOf<RequestState | null>()
})

test('useZoneState refuses arguments', () => {
  // @ts-expect-error useZoneState takes no arguments
  useZoneState('payments')
})
