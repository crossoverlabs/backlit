import { expect, test } from 'vitest'
import type { NumberField } from '@usebacklit/protocol'

import { resolveField } from '../src/main.ts'

test('moves the options of a wrapped value onto the field', () => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    decimals: 0,
    role: 'summary',
    variant: 'plain',
  }

  expect(resolveField(node, { value: 3, decimals: 2, max: 5 })).toEqual({
    field: { ...node, decimals: 2, max: 5 },
    value: 3,
  })
})

test.each([
  { label: 'a plain value', value: 3 },
  { label: 'null', value: null },
  { label: 'an object with no value key', value: { amount: 3 } },
])('returns $label as it is, with the node unchanged', ({ value }) => {
  const node: NumberField = {
    kind: 'number',
    name: 'stock',
    label: 'Stock',
    role: 'summary',
    variant: 'plain',
  }

  const resolved = resolveField(node, value)

  expect(resolved.value).toBe(value)
  expect(resolved.field).toBe(node)
})
