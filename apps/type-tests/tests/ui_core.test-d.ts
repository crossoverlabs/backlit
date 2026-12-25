import { expectTypeOf, test } from 'vitest'
import type { BooleanField, EmbedNode, ZoneNode } from '@usebacklit/protocol'
import {
  RecordValue,
  UrlStateProvider,
  useUrlState,
  useZone,
  type RawStateRecord,
  type RawStateValue,
  type RouterAdapterContract,
  type UrlStateOptions,
  type UrlStateResult,
  type UrlStateWriteOptions,
  type ZoneResult,
} from '@usebacklit/ui-core'

import type { RatingField } from '../src/protocol.ts'

test('RecordValue infers the rating field type in the summary role', () => {
  const rating = {} as Extract<RatingField, { role: 'summary' }>

  expectTypeOf(new RecordValue(rating, { value: 4, max: 10 })).toEqualTypeOf<
    RecordValue<Extract<RatingField, { role: 'summary' }>>
  >()
})

test('preserves the boolean print role on RecordValue.field', () => {
  const printed = {} as Extract<BooleanField, { role: 'print' }>

  expectTypeOf(new RecordValue(printed, true).field).toEqualTypeOf<
    Extract<BooleanField, { role: 'print' }>
  >()
})

test('useZone accepts EmbedNode, rejects ZoneNode, and returns ZoneResult from the built ui-core package', () => {
  expectTypeOf(useZone).parameters.toEqualTypeOf<[node: EmbedNode]>()
  expectTypeOf(useZone).returns.toEqualTypeOf<ZoneResult>()

  const checkInvalidZone = (zone: ZoneNode) => {
    // @ts-expect-error -- useZone accepts EmbedNode, not a bare ZoneNode
    useZone(zone)
  }
  void checkInvalidZone
})

test('exposes UrlStateProvider, useUrlState, and raw-search RouterAdapterContract from the built ui-core package', () => {
  expectTypeOf(UrlStateProvider).parameter(0).toEqualTypeOf<{ children: React.ReactNode }>()
  expectTypeOf(useUrlState).toEqualTypeOf<
    (key: string, options?: UrlStateOptions) => UrlStateResult
  >()
  expectTypeOf<RawStateRecord>().toEqualTypeOf<{ [key: string]: RawStateValue }>()
  expectTypeOf<UrlStateWriteOptions>().toEqualTypeOf<{ replace?: boolean }>()
  expectTypeOf<ReturnType<RouterAdapterContract['useLocation']>>().toEqualTypeOf<{
    pathname: string
    search: string
  }>()
  expectTypeOf<ReturnType<RouterAdapterContract['useNavigate']>>().toEqualTypeOf<
    (to: string, options?: { replace?: boolean; scroll?: boolean }) => void
  >()
})
