import type { RawStateRecord, RawStateValue } from '@usebacklit/protocol'
import type React from 'react'
import { expectTypeOf, test } from 'vitest'

import {
  type E_MISSING_URL_STATE_PROVIDER,
  UrlStateProvider,
  useUrlState,
  type RawStateRecord as ReexportedRawStateRecord,
  type RawStateValue as ReexportedRawStateValue,
  type UrlStateOptions,
  type UrlStateResult,
  type UrlStateWriteOptions,
} from '../../src/main.ts'

test('RawStateValue and RawStateRecord match @usebacklit/protocol', () => {
  expectTypeOf<ReexportedRawStateValue>().toEqualTypeOf<RawStateValue>()
  expectTypeOf<ReexportedRawStateRecord>().toEqualTypeOf<RawStateRecord>()
})

test('UrlStateProvider takes children and returns a ReactElement', () => {
  expectTypeOf<React.ComponentProps<typeof UrlStateProvider>>().toEqualTypeOf<{
    children: React.ReactNode
  }>()
  expectTypeOf(UrlStateProvider).returns.toEqualTypeOf<React.ReactElement>()
})

test('E_MISSING_URL_STATE_PROVIDER is an error with a code', () => {
  expectTypeOf<InstanceType<typeof E_MISSING_URL_STATE_PROVIDER>>().toExtend<
    Error & { code: string }
  >()
})

test('UrlStateOptions accepts optional definesResult and dependsOnResult booleans', () => {
  expectTypeOf<UrlStateOptions>().toEqualTypeOf<{
    definesResult?: boolean
    dependsOnResult?: boolean
  }>()
})

test('UrlStateWriteOptions accepts optional replace boolean', () => {
  expectTypeOf<UrlStateWriteOptions>().toEqualTypeOf<{
    replace?: boolean
  }>()
})

test('useUrlState takes a key and optional UrlStateOptions and returns UrlStateResult', () => {
  expectTypeOf(useUrlState).toEqualTypeOf<
    (key: string, options?: UrlStateOptions) => UrlStateResult
  >()
  expectTypeOf<UrlStateResult>().toEqualTypeOf<{
    value: RawStateValue | undefined
    set: (next: RawStateValue | undefined, options?: UrlStateWriteOptions) => void
    clear: (options?: UrlStateWriteOptions) => void
  }>()
})

test('useUrlState refuses a missing key or non-string key', () => {
  // @ts-expect-error key is required
  useUrlState()
  // @ts-expect-error key must be a string
  useUrlState(42)
})

test('useUrlState refuses non-boolean dependency options', () => {
  // @ts-expect-error definesResult must be a boolean
  useUrlState('status', { definesResult: 'yes' })
  // @ts-expect-error dependsOnResult must be a boolean
  useUrlState('page', { dependsOnResult: 1 })
})

test('useUrlState set refuses non-raw state values like numbers or booleans', () => {
  const state = useUrlState('page')
  state.set('2')
  state.set(['paid', 'open'])
  state.set({ currency: 'USD' })
  state.set(undefined)
  state.set('2', { replace: true })
  state.clear()
  state.clear({ replace: true })

  // @ts-expect-error raw URL state leaves must be strings, string arrays, or nested records
  state.set(2)
  // @ts-expect-error raw URL state leaves must not be booleans
  state.set(true)
  // @ts-expect-error replace must be a boolean
  state.set('2', { replace: 'yes' })
})
