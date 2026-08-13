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
import { remap } from '../helpers.ts'
import { defaultRemapper } from '../../src/fields_remapper.ts'
import { fields, type GroupFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | group | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .group('address', [fields.text('line1'), fields.text('city')])
      .setLabel('Address')
      .setDescription('Where the order ships to')
      [TO_NODE]()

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
    const node = fields.group('address', [])[TO_NODE]()

    assert.deepEqual(node, { kind: 'group', name: 'address', label: '', fields: [] })
  })

  test('hold a group, so a group may nest', ({ assert }) => {
    const node = fields
      .group('shipping', [fields.group('address', [fields.text('city')])])
      [TO_NODE]()

    assert.equal(node.fields[0]!.kind, 'group')
  })

  test('copy independently of the field list it was built from', ({ assert }) => {
    const original = fields.group('address', [fields.text('line1')]).setLabel('Address')
    const cloned = original.clone().setLabel('Billing address')

    assert.equal(original[TO_NODE]().label, 'Address')
    assert.equal(cloned[TO_NODE]().label, 'Billing address')
  })

  test('carry its name at the type level', ({ expectTypeOf }) => {
    expectTypeOf(fields.group('address', [])).toExtend<GroupFieldBuilder<'address'>>()
  })
})

test.group('Field | group | remapper', () => {
  const addressField = fields
    .group('address', [fields.text('line1'), fields.number('postcode')])
    .setLabel('Address')
    [TO_NODE]() as GroupField

  test('assemble an object by reading each field off the record', ({ assert }) => {
    const { result, reason } = remap(
      defaultRemapper.group,
      { line1: '12 Baker St', postcode: 6 },
      addressField
    )

    assert.deepEqual(result, { line1: '12 Baker St', postcode: 6 })
    assert.isUndefined(reason)
  })

  test('coerce each field against its own kind', ({ assert }) => {
    const { result } = remap(defaultRemapper.group, { line1: 12, postcode: '6' }, addressField)

    assert.deepEqual(result, { line1: '12', postcode: 6 })
  })

  test('emit null for an empty group rather than an empty object', ({ assert }) => {
    assert.isNull(remap(defaultRemapper.group, null, addressField).result)
    assert.isNull(remap(defaultRemapper.group, undefined, addressField).result)
  })

  test('report a value that is not a record', ({ assert }) => {
    const { result, reason } = remap(defaultRemapper.group, 'nope', addressField)

    assert.isUndefined(result)
    assert.include(reason!, 'record')
  })

  test('name the field it came from when one is missing', ({ assert }) => {
    const { result, reason } = remap(defaultRemapper.group, { line1: 'x' }, addressField)

    assert.deepEqual(result, { line1: 'x' })
    assert.include(reason!, 'postcode')
  })

  test('leave out a field that could not be coerced', ({ assert }) => {
    const { result, reason } = remap(
      defaultRemapper.group,
      { line1: 'x', postcode: 'nope' },
      addressField
    )

    assert.deepEqual(result, { line1: 'x' })
    assert.include(reason!, 'postcode')
  })
})
