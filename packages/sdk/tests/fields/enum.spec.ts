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
      .enum('role', ROLE_OPTIONS, {
        label: 'Role',
        displayVariant: 'badge',
        inputVariant: 'checkboxes',
        cardinality: 'many',
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'enum',
      name: 'role',
      label: 'Role',
      options: ROLE_OPTIONS,
      displayVariant: 'badge',
      inputVariant: 'checkboxes',
      cardinality: 'many',
    })
  })

  test('carry the options with only the required arguments', ({ assert }) => {
    assert.deepEqual(fields.enum('role', ROLE_OPTIONS)[TO_NODE](), {
      kind: 'enum',
      name: 'role',
      label: '',
      options: ROLE_OPTIONS,
    })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.enum('role', ROLE_OPTIONS)[TO_NODE]()

    assert.notProperty(node, 'displayVariant')
    assert.notProperty(node, 'inputVariant')
    assert.notProperty(node, 'cardinality')
  })
})

test.group('Field | enum | types', () => {
  test('preserve the field name and the options as literals', ({ expectTypeOf }) => {
    expectTypeOf(fields.enum('role', ROLE_OPTIONS)).toEqualTypeOf<
      EnumFieldBuilder<'role', typeof ROLE_OPTIONS>
    >()
  })

  test('hand back the option values and labels as tuples of literals', ({ expectTypeOf }) => {
    const role = fields.enum('role', [
      { value: 'admin', label: 'Admin' },
      { value: 'user', label: 'User' },
    ])

    expectTypeOf(role.getOptionValues()).toEqualTypeOf<readonly ['admin', 'user']>()
    expectTypeOf(role.getOptionLabels()).toEqualTypeOf<readonly ['Admin', 'User']>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.enum('role', ROLE_OPTIONS)[TO_NODE]()).toExtend<EnumField>()
  })

  test('reject an input variant outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not an enum input variant
    fields.enum('role', ROLE_OPTIONS, { inputVariant: 'bogus' })
  })

  test('keep choices outside field configuration', () => {
    const role = fields.enum('role', ROLE_OPTIONS)

    // @ts-expect-error New choices define a different enum field.
    role.configure({ options: [] })
  })
})

test.group('Field | enum | options', () => {
  test('list the option values and labels in declaration order', ({ assert }) => {
    const role = fields.enum('role', ROLE_OPTIONS)

    assert.deepEqual(role.getOptionValues(), ['admin', 'user'])
    assert.deepEqual(role.getOptionLabels(), ['Admin', 'User'])
  })
})

test.group('Field | enum | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.enum('role', ROLE_OPTIONS, { label: 'Role', cardinality: 'one' })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('emit an options array of its own, leaving the builder alone', ({ assert }) => {
    // Widened on purpose: this test mutates the emitted options, which a
    // literal-typed tuple would refuse at compile time.
    const options: EnumField['options'] = [{ value: 'admin', label: 'Admin' }]
    const source = fields.enum('role', options)

    source[TO_NODE]().options.push({ value: 'user', label: 'User' })

    assert.lengthOf(source[TO_NODE]().options, 1)
    assert.deepEqual(source.getOptionValues(), ['admin'])
  })
})
