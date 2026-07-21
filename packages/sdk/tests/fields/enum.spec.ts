/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { EnumField } from '@backlit/contract'

import { ROLE_OPTIONS } from '../helpers.ts'
import { TO_NODE } from '../../src/symbols.ts'
import { fields, type EnumFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | enum | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .enum('role', ROLE_OPTIONS)
      .useLabel('Role')
      .useDisplayHint('badge')
      .useInputHint('checkboxes')
      .useCardinality('many')
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'enum',
      key: 'role',
      label: 'Role',
      options: ROLE_OPTIONS,
      displayHint: 'badge',
      inputHint: 'checkboxes',
      cardinality: 'many',
    })
  })

  test('carry the options with only the required arguments', ({ assert }) => {
    assert.deepEqual(fields.enum('role', ROLE_OPTIONS)[TO_NODE](), {
      kind: 'enum',
      key: 'role',
      label: '',
      options: ROLE_OPTIONS,
    })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.enum('role', ROLE_OPTIONS)[TO_NODE]()

    assert.notProperty(node, 'displayHint')
    assert.notProperty(node, 'inputHint')
    assert.notProperty(node, 'cardinality')
  })
})

test.group('Field | enum | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.enum('role', ROLE_OPTIONS)).toEqualTypeOf<EnumFieldBuilder<'role'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.enum('role', ROLE_OPTIONS)[TO_NODE]()).toExtend<EnumField>()
  })

  test('reject an input hint outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not an enum inputHint
    fields.enum('role', ROLE_OPTIONS).useInputHint('bogus')
  })
})

test.group('Field | enum | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.enum('role', ROLE_OPTIONS).useLabel('Role').useCardinality('one')

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('give the clone its own options array', ({ assert }) => {
    const source = fields.enum('role', [{ value: 'admin', label: 'Admin' }])
    const clone = source.clone()

    clone[TO_NODE]().options.push({ value: 'user', label: 'User' })

    assert.lengthOf(source[TO_NODE]().options, 1)
    assert.lengthOf(clone[TO_NODE]().options, 2)
  })
})
