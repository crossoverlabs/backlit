import { expectTypeOf, test } from 'vitest'
import type { BooleanField } from '@usebacklit/protocol'
import { RecordValue } from '@usebacklit/ui-core'

import type { RatingField } from '../src/protocol.ts'

test('resolves a node of the merged kind', () => {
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
