import type { NumberField } from '@usebacklit/protocol'
import { expect, test } from 'vitest'

import { RecordValue } from '../../src/main.ts'

test('merges record-specific options into the field', () => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
    decimals: 0,
  }

  const resolvedFieldValue = new RecordValue(node, { value: 3, decimals: 2, max: 5 })

  expect(resolvedFieldValue.field).toEqual({ ...node, decimals: 2, max: 5 })
})

test('extracts the plain value from a wrapped record value', () => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
    decimals: 0,
  }

  const resolvedFieldValue = new RecordValue(node, { value: 3, decimals: 2, max: 5 })

  expect(resolvedFieldValue.value).toBe(3)
})

test('preserves null when unwrapping a record value', () => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
  }

  const resolvedFieldValue = new RecordValue(node, { value: null, max: 5 })

  expect(resolvedFieldValue.value).toBeNull()
})

test.each([
  { label: 'a number', value: 3 },
  { label: 'null', value: null },
  { label: 'an array', value: [1, 2] },
  { label: 'an object with no value key', value: { amount: 3 } },
])('leaves the field unchanged when the value is $label', ({ value }) => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
  }

  const resolvedFieldValue = new RecordValue(node, value)

  expect(resolvedFieldValue.field).toBe(node)
})

test.each([
  { label: 'a number', value: 3 },
  { label: 'null', value: null },
  { label: 'an array', value: [1, 2] },
  { label: 'an object with no value key', value: { amount: 3 } },
])('keeps the value as it is when the value is $label', ({ value }) => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
  }

  const resolvedFieldValue = new RecordValue(node, value)

  expect(resolvedFieldValue.value).toBe(value)
})
