import { expectTypeOf, test } from 'vitest'

import {
  useUrlState,
  type RawStateRecord,
  type RawStateValue,
  type UrlStateOptions,
  type UrlStateResult,
  type UrlStateWriteOptions,
} from '../../src/main.ts'

test('useUrlState takes a key and optional UrlStateOptions and returns UrlStateResult', () => {
  expectTypeOf(useUrlState).toEqualTypeOf<
    (key: string, options?: UrlStateOptions) => UrlStateResult
  >()
  expectTypeOf<UrlStateOptions>().toEqualTypeOf<{
    definesResult?: boolean
    dependsOnResult?: boolean
  }>()
  expectTypeOf<UrlStateWriteOptions>().toEqualTypeOf<{ replace?: boolean }>()
  expectTypeOf<UrlStateResult>().toEqualTypeOf<{
    value: RawStateValue | undefined
    set: (next: RawStateValue | undefined, options?: UrlStateWriteOptions) => void
    clear: (options?: UrlStateWriteOptions) => void
  }>()
})

test('useUrlState accepts raw string, array, record, and undefined values and refuses non-raw values', () => {
  const statusState = useUrlState('status', { definesResult: true })
  const paginationState = useUrlState('page', { dependsOnResult: true })

  statusState.set('paid')
  statusState.set(['paid', 'open'])
  statusState.set({ from: '2026-01-01', to: '2026-12-31' })
  statusState.set(undefined)
  statusState.set('open', { replace: true })
  paginationState.clear()
  paginationState.clear({ replace: true })

  expectTypeOf<RawStateRecord>().toEqualTypeOf<{ [key: string]: RawStateValue }>()

  // @ts-expect-error key is required
  useUrlState()
  // @ts-expect-error key must be a string
  useUrlState(42)
  // @ts-expect-error definesResult must be a boolean
  useUrlState('status', { definesResult: 'yes' })
  // @ts-expect-error dependsOnResult must be a boolean
  useUrlState('page', { dependsOnResult: 1 })
  // @ts-expect-error raw URL state values cannot be numbers
  statusState.set(42)
  // @ts-expect-error raw URL state values cannot be booleans
  statusState.set(true)
  // @ts-expect-error replace must be a boolean
  statusState.set('paid', { replace: 'yes' })
  // @ts-expect-error replace must be a boolean
  paginationState.clear({ replace: 1 })
})
