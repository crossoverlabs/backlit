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

import { TO_NODE, VALUE_FOR } from '../../src/symbols.ts'
import { fields, type TextFieldBuilder } from '../../src/builders/fields/main.ts'

/** Collects the defects a value build reports, in place of the value. */
function collect() {
  const defects: string[] = []
  const report = (message: string) => {
    defects.push(message)
    return undefined
  }
  return { defects, report }
}

test.group('Field | text | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .text('email', {
        label: 'Email',
        format: 'email',
        inputVariant: 'textarea',
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'text',
      name: 'email',
      label: 'Email',
      format: 'email',
      inputVariant: 'textarea',
    })
  })

  test('produce a markdown node', ({ assert }) => {
    const node = fields.text('body', { label: 'Body', format: 'markdown' })[TO_NODE]()

    assert.deepEqual(node, {
      kind: 'text',
      name: 'body',
      label: 'Body',
      format: 'markdown',
    })
  })

  test('produce an indicator node with a static tone', ({ assert }) => {
    const node = fields
      .text('queue', { label: 'Queue', displayVariant: 'indicator', tone: 'warning' })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'text',
      name: 'queue',
      label: 'Queue',
      displayVariant: 'indicator',
      tone: 'warning',
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.text('email')[TO_NODE](), { kind: 'text', name: 'email', label: '' })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.text('email', { label: 'Email' })[TO_NODE]()

    assert.notProperty(node, 'format')
    assert.notProperty(node, 'displayVariant')
    assert.notProperty(node, 'inputVariant')
  })
})

// A per-record tone or colour rides beside the string, and a static one stays
// on the node ([[0132]], [[0200]]).
test.group('Field | text | value', () => {
  test('carry a per-record colour beside the string', ({ assert }) => {
    const name = fields
      .text('name', { displayVariant: 'indicator' })
      .configure((row: { name: string; color: string }) => ({ color: row.color }))
    const { defects, report } = collect()

    const value = name[VALUE_FOR]({ name: 'Bugs', color: '#d73a4a' }, name[TO_NODE](), report)

    assert.deepEqual(value, { value: 'Bugs', color: '#d73a4a' })
    assert.deepEqual(defects, [])
  })

  test('carry a per-record tone beside the string', ({ assert }) => {
    const queue = fields
      .text('queue', { displayVariant: 'indicator' })
      .configure((row: { queue: string; urgent: boolean }) => ({
        tone: row.urgent ? ('danger' as const) : ('neutral' as const),
      }))
    const { report } = collect()

    assert.deepEqual(
      queue[VALUE_FOR]({ queue: 'billing', urgent: true }, queue[TO_NODE](), report),
      { value: 'billing', tone: 'danger' }
    )
  })

  test('keep the value a plain string when the tone is static', ({ assert }) => {
    const queue = fields.text('queue', { displayVariant: 'indicator', tone: 'warning' })
    const { report } = collect()

    assert.equal(queue[VALUE_FOR]({ queue: 'billing' }, queue[TO_NODE](), report), 'billing')
  })

  test('keep the value a plain string for the input role', ({ assert }) => {
    const name = fields
      .text('name', { displayVariant: 'indicator' })
      .configure((row: { name: string; color: string }) => ({ color: row.color }))
    const { report } = collect()

    const value = name[VALUE_FOR]({ name: 'Bugs', color: '#d73a4a' }, name[TO_NODE](), report, {
      role: 'input',
    })

    assert.equal(value, 'Bugs')
  })

  test('report a per-record option on a field without the indicator', ({ assert }) => {
    const name = fields
      .text('name')
      .configure((row: { name: string; color: string }) => ({ color: row.color }))
    const { defects, report } = collect()

    const value = name[VALUE_FOR]({ name: 'Bugs', color: '#d73a4a' }, name[TO_NODE](), report)

    assert.isUndefined(value)
    assert.deepEqual(defects, ['a per-record tone or colour needs the indicator display variant'])
  })

  test('report a tone outside the five, and an empty colour', ({ assert }) => {
    const tone = fields
      .text('name', { displayVariant: 'indicator' })
      .configure(() => ({ tone: 'purple' }) as {})
    const color = fields
      .text('name', { displayVariant: 'indicator' })
      .configure(() => ({ color: ' ' }))
    const { defects, report } = collect()

    assert.isUndefined(tone[VALUE_FOR]({ name: 'Bugs' }, tone[TO_NODE](), report))
    assert.isUndefined(color[VALUE_FOR]({ name: 'Bugs' }, color[TO_NODE](), report))
    assert.deepEqual(defects, [
      'expected a tone of neutral, info, success, warning, danger, got "purple"',
      'expected a CSS colour string',
    ])
  })
})

test.group('Field | text | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('email')).toEqualTypeOf<TextFieldBuilder<'email'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('email')[TO_NODE]()).toExtend<TextField>()
  })

  test('reject a format outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a text format
    fields.text('email', { format: 'bogus' })
  })

  test('reject a display variant outside the allowed union', () => {
    // @ts-expect-error 'email' is a format, not a display variant
    fields.text('email', { displayVariant: 'email' })
  })

  test('reject a tone outside the allowed union', () => {
    // @ts-expect-error 'purple' is not a tone
    fields.text('queue', { displayVariant: 'indicator', tone: 'purple' })
  })

  test('let a per-record callback return a tone or a colour only', () => {
    fields
      .text('name', { displayVariant: 'indicator' })
      // @ts-expect-error a format is static configuration
      .configure((row: { name: string }) => ({ format: 'email' }))
  })
})

test.group('Field | text | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.text('email', {
      label: 'Email',
      format: 'email',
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
