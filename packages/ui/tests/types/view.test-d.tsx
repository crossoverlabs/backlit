import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import { BacklitView, useRequestState, type RequestState } from '../../src/main.ts'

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

test('useRequestState takes no arguments and returns RequestState', () => {
  expectTypeOf(useRequestState).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useRequestState).returns.toEqualTypeOf<RequestState>()
})

test('useRequestState refuses arguments', () => {
  // @ts-expect-error useRequestState takes no arguments
  useRequestState('invoices')
})
