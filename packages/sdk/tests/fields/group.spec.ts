/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { GroupField } from '@backlit/contract'

import { TO_NODE } from '../../src/symbols.ts'
import { createDisplayRemapperMap, remap, viewContext } from '../helpers.ts'
import { fields, type GroupFieldBuilder } from '../../src/builders/fields/main.ts'

const displayRemappers = createDisplayRemapperMap()

const ctx = viewContext({ resource: 'orders', name: 'list', params: [] })

test.group('Field | group | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .group('address', [fields.text('line1'), fields.text('city')], {
        label: 'Address',
        description: 'Where the order ships to',
      })
      [TO_NODE](ctx)

    assert.deepEqual(node, {
      kind: 'group',
      name: 'address',
      label: 'Address',
      description: 'Where the order ships to',
      fields: [
        { kind: 'text', name: 'line1', label: '' },
        { kind: 'text', name: 'city', label: '' },
      ],
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    const node = fields.group('address', [])[TO_NODE](ctx)

    assert.deepEqual(node, { kind: 'group', name: 'address', label: '', fields: [] })
  })

  test('hold a group, so a group may nest', ({ assert }) => {
    const node = fields
      .group('shipping', [fields.group('address', [fields.text('city')])])
      [TO_NODE](ctx)

    assert.equal(node.fields[0]!.kind, 'group')
  })

  test('copy independently of the field list it was built from', ({ assert }) => {
    const original = fields.group('address', [fields.text('line1')], { label: 'Address' })
    const cloned = original.configure({ label: 'Billing address' })

    assert.equal(original[TO_NODE](ctx).label, 'Address')
    assert.equal(cloned[TO_NODE](ctx).label, 'Billing address')
  })

  test('carry its name at the type level', ({ expectTypeOf }) => {
    expectTypeOf(fields.group('address', [])).toExtend<GroupFieldBuilder<'address'>>()
  })

  test('keep child fields outside field configuration', () => {
    const address = fields.group('address', [fields.text('city')])

    // @ts-expect-error New children define a different group field.
    address.configure({ fields: [] })
  })
})

test.group('Field | group | remapper', () => {
  const addressField = fields
    .group('address', [fields.text('line1'), fields.number('postcode')], { label: 'Address' })
    [TO_NODE](ctx) as GroupField

  test('assemble an object by reading each field off the record', ({ assert }) => {
    const { result, reason } = remap(displayRemappers.group, undefined, addressField, {
      line1: '12 Baker St',
      postcode: 6,
    })

    assert.deepEqual(result, { line1: '12 Baker St', postcode: 6 })
    assert.isUndefined(reason)
  })

  test('remap each field against its own kind', ({ assert }) => {
    const { result } = remap(displayRemappers.group, undefined, addressField, {
      line1: 12,
      postcode: '6',
    })

    assert.deepEqual(result, { line1: '12', postcode: 6 })
  })

  test('treat a missing member as empty — presence checks live with the field', ({ assert }) => {
    const { result, reason } = remap(displayRemappers.group, undefined, addressField, {
      line1: 'x',
    })

    // The remapper converts values and nothing else ([[0131]]): an absent
    // member converts to null, and reporting absence is the emit loop's job.
    assert.deepEqual(result, { line1: 'x', postcode: null })
    assert.isUndefined(reason)
  })

  test('leave out a field that could not be remapped', ({ assert }) => {
    const { result, reason } = remap(displayRemappers.group, undefined, addressField, {
      line1: 'x',
      postcode: 'nope',
    })

    assert.deepEqual(result, { line1: 'x' })
    assert.include(reason!, 'postcode')
  })
})
