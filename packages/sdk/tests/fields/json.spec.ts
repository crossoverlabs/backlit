/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { JsonField } from '@backlit/contract'

import { TO_NODE, VALUE_FOR } from '../../src/symbols.ts'
import { fields, type JsonFieldBuilder } from '../../src/builders/fields/main.ts'

/** Collects the defects a value build reports, in place of the value. */
function collect() {
  const defects: string[] = []
  const report = (message: string) => {
    defects.push(message)
    return undefined
  }
  return { defects, report }
}

test.group('Field | json | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .json('metadata', { label: 'Metadata', description: 'What the provider sent' })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'json',
      name: 'metadata',
      label: 'Metadata',
      description: 'What the provider sent',
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.json('metadata')[TO_NODE](), {
      kind: 'json',
      name: 'metadata',
      label: '',
    })
  })
})

// A JSON column arrives as an object or as JSON text, and the wire value is
// the text in both cases ([[0201]]).
test.group('Field | json | value', () => {
  test('give the display role the object stringified, and the text as it is', ({ assert }) => {
    const metadata = fields.json('metadata')
    const { defects, report } = collect()

    const fromObject = metadata[VALUE_FOR](
      { metadata: { plan: 'pro', seats: [1, 2] } },
      metadata[TO_NODE](),
      report
    )
    const fromText = metadata[VALUE_FOR]({ metadata: 'not json' }, metadata[TO_NODE](), report)

    assert.equal(fromObject, '{"plan":"pro","seats":[1,2]}')
    assert.equal(fromText, 'not json')
    assert.deepEqual(defects, [])
  })

  test('give the input role the object with an indent, and the text as it is', ({ assert }) => {
    const metadata = fields.json('metadata')
    const { report } = collect()
    const input = { role: 'input' } as const

    assert.equal(
      metadata[VALUE_FOR]({ metadata: { plan: 'pro' } }, metadata[TO_NODE](), report, input),
      '{\n  "plan": "pro"\n}'
    )
    assert.equal(
      metadata[VALUE_FOR]({ metadata: '{"plan":"pro"}' }, metadata[TO_NODE](), report, input),
      '{"plan":"pro"}'
    )
  })

  test('give null for an absent value in both roles', ({ assert }) => {
    const metadata = fields.json('metadata')
    const { report } = collect()

    assert.isNull(metadata[VALUE_FOR]({ metadata: null }, metadata[TO_NODE](), report))
    assert.isNull(
      metadata[VALUE_FOR]({ metadata: null }, metadata[TO_NODE](), report, { role: 'input' })
    )
  })

  test('report a value JSON cannot write', ({ assert }) => {
    const metadata = fields.json('metadata')
    const { defects, report } = collect()
    const circular: Record<string, unknown> = {}
    circular.self = circular

    assert.isUndefined(metadata[VALUE_FOR]({ metadata: Number.NaN }, metadata[TO_NODE](), report))
    assert.isUndefined(
      metadata[VALUE_FOR]({ metadata: () => {} } as never, metadata[TO_NODE](), report)
    )
    assert.isUndefined(
      metadata[VALUE_FOR]({ metadata: circular } as never, metadata[TO_NODE](), report)
    )
    assert.deepEqual(defects.slice(0, 2), [
      'expected a finite number',
      'expected a JSON value, got function',
    ])
    assert.include(defects[2], 'expected a value JSON can write')
  })

  test('report a field missing from the record', ({ assert }) => {
    const metadata = fields.json('metadata')
    const { defects, report } = collect()

    assert.isUndefined(metadata[VALUE_FOR]({} as never, metadata[TO_NODE](), report))
    assert.deepEqual(defects, ['the field is missing from the record'])
  })
})

test.group('Field | json | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.json('metadata')).toEqualTypeOf<JsonFieldBuilder<'metadata'>>()
  })

  test('emit a node assignable to the contract type', ({ expectTypeOf }) => {
    expectTypeOf(fields.json('metadata')[TO_NODE]()).toExtend<JsonField>()
  })
})

test.group('Field | json | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.json('metadata', { label: 'Metadata' })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the clone from the source', ({ assert }) => {
    const source = fields.json('metadata', { label: 'Metadata' })
    const clone = source.configure({ label: 'Payload' })

    assert.equal(source[TO_NODE]().label, 'Metadata')
    assert.equal(clone[TO_NODE]().label, 'Payload')
  })
})
