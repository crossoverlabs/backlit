import type { ZoneAddress } from '@usebacklit/protocol'
import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  BacklitView,
  useCurrentZone,
  useRequestState,
  type CurrentZone,
  type RequestState,
} from '../../src/main.ts'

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

test('useCurrentZone takes no arguments and returns CurrentZone or null', () => {
  expectTypeOf<CurrentZone>().toEqualTypeOf<{ id: string; address: ZoneAddress }>()
  expectTypeOf(useCurrentZone).parameters.toEqualTypeOf<[]>()
  expectTypeOf(useCurrentZone).returns.toEqualTypeOf<CurrentZone | null>()
})

test('useCurrentZone refuses arguments', () => {
  // @ts-expect-error useCurrentZone takes no arguments
  useCurrentZone('zone-1')
})
