import { expect, test } from 'vitest'

import { RecordValue } from '../../src/main.ts'
import { numberField } from '../helpers/fields.ts'

test('merges the options of a wrapped record value onto the field', () => {
  const node = numberField({ decimals: 0 })

  const record = new RecordValue(node, { value: 3, decimals: 2, max: 5 })

  expect(record.field).toEqual({ ...node, decimals: 2, max: 5 })
})

test('reads the plain value out of a wrapped record value', () => {
  const node = numberField({ decimals: 0 })

  const record = new RecordValue(node, { value: 3, decimals: 2, max: 5 })

  expect(record.value).toBe(3)
})

test('unwraps a wrapped record value whose plain value is null', () => {
  const node = numberField()

  const record = new RecordValue(node, { value: null, max: 5 })

  expect(record.value).toBeNull()
})

test.each([
  { label: 'a number', value: 3 },
  { label: 'null', value: null },
  { label: 'an array', value: [1, 2] },
  { label: 'an object with no value key', value: { amount: 3 } },
])('leaves the field unchanged when the value is $label', ({ value }) => {
  const node = numberField()

  const record = new RecordValue(node, value)

  expect(record.field).toBe(node)
})

test.each([
  { label: 'a number', value: 3 },
  { label: 'null', value: null },
  { label: 'an array', value: [1, 2] },
  { label: 'an object with no value key', value: { amount: 3 } },
])('keeps the value as it is when the value is $label', ({ value }) => {
  const node = numberField()

  const record = new RecordValue(node, value)

  expect(record.value).toBe(value)
})
