/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { TextField } from '@backlit/contract'

import { TO_NODE } from '../../src/symbols.ts'
import { fields, type TextFieldBuilder } from '../../src/builders/fields/main.ts'

test.group('Field | text | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .text('email', {
        label: 'Email',
        displayVariant: 'email',
        inputVariant: 'textarea',
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'text',
      name: 'email',
      label: 'Email',
      displayVariant: 'email',
      inputVariant: 'textarea',
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.text('email')[TO_NODE](), { kind: 'text', name: 'email', label: '' })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.text('email', { label: 'Email' })[TO_NODE]()

    assert.notProperty(node, 'displayVariant')
    assert.notProperty(node, 'inputVariant')
  })
})

test.group('Field | text | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('email')).toEqualTypeOf<TextFieldBuilder<'email'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('email')[TO_NODE]()).toExtend<TextField>()
  })

  test('reject a display variant outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a text display variant
    fields.text('email', { displayVariant: 'bogus' })
  })
})

test.group('Field | text | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.text('email', {
      label: 'Email',
      displayVariant: 'email',
      inputVariant: 'input',
    })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the clone from the source', ({ assert }) => {
    const source = fields.text('email', { label: 'Email' })
    const clone = source.configure({ label: 'Work email' })

    assert.equal(source[TO_NODE]().label, 'Email')
    assert.equal(clone[TO_NODE]().label, 'Work email')
  })

  test('preserve the field name type', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('email').clone()).toEqualTypeOf<TextFieldBuilder<'email'>>()
  })
})
