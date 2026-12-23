import { expectTypeOf, test } from 'vitest'
import type { BooleanField, EmbedNode, ZoneNode } from '@usebacklit/protocol'
import { RecordValue, useZone, type ZoneResult } from '@usebacklit/ui-core'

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

test('useZone accepts ZoneNode, rejects EmbedNode, and returns ZoneResult from the built ui-core package', () => {
  expectTypeOf(useZone).parameters.toEqualTypeOf<[node: ZoneNode]>()
  expectTypeOf(useZone).returns.toEqualTypeOf<ZoneResult>()

  const checkInvalidEmbed = (embed: EmbedNode) => {
    // @ts-expect-error -- useZone accepts ZoneNode, not a wrapped EmbedNode
    useZone(embed)
  }
  void checkInvalidEmbed
})
