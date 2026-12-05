/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BooleanField } from '@backlit/protocol'

import { collectDefects } from '../helpers/defects.ts'
import { fields, TO_NODE, VALUE_FOR, type BooleanFieldBuilder } from '../../src/main.ts'

test.group('Field | boolean | node', () => {
  test('produce a node with every option set', ({ assert }) => {
    const node = fields
      .boolean('verified', {
        label: 'Verified',
        description: 'Checked by the team',
        summaryVariant: 'badge',
        detailVariant: 'check',
        inputVariant: 'toggle',
      })
      [TO_NODE]()

    assert.deepEqual(node, {
      kind: 'boolean',
      name: 'verified',
      label: 'Verified',
      description: 'Checked by the team',
      summaryVariant: 'badge',
      detailVariant: 'check',
      inputVariant: 'toggle',
    })
  })

  test('default the label to an empty string', ({ assert }) => {
    assert.deepEqual(fields.boolean('active')[TO_NODE](), {
      kind: 'boolean',
      name: 'active',
      label: '',
    })
  })

  test('omit optionals that were never set', ({ assert }) => {
    const node = fields.boolean('active', { label: 'Active' })[TO_NODE]()

    assert.notProperty(node, 'summaryVariant')
    assert.notProperty(node, 'detailVariant')
    assert.notProperty(node, 'inputVariant')
  })
})

test.group('Field | boolean | value', () => {
  test('convert "{raw}" to {expected} in the {role} role')
    .with([
      { raw: true, expected: true, role: 'summary' },
      { raw: false, expected: false, role: 'summary' },
      { raw: 1, expected: true, role: 'detail' },
      { raw: 0, expected: false, role: 'detail' },
      { raw: 'TRUE', expected: true, role: 'input' },
      { raw: ' false ', expected: false, role: 'input' },
      { raw: '1', expected: true, role: 'summary' },
      { raw: '0', expected: false, role: 'summary' },
      { raw: null, expected: null, role: 'summary' },
      { raw: undefined, expected: null, role: 'input' },
    ] as const)
    .run(({ assert }, { raw, expected, role }) => {
      const field = fields.boolean('isPaid')
      const { report, reasons } = collectDefects()

      assert.strictEqual(
        field[VALUE_FOR]({ isPaid: raw }, field[TO_NODE](), report, { role }),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('use the summary role by default', ({ assert }) => {
    const field = fields.boolean('isPaid')
    const { report } = collectDefects()

    assert.isTrue(field[VALUE_FOR]({ isPaid: 1 }, field[TO_NODE](), report))
  })

  test('report a value that is not a boolean', ({ assert }) => {
    const field = fields.boolean('isPaid')
    const { report, reasons } = collectDefects()

    assert.isUndefined(field[VALUE_FOR]({ isPaid: 'yes' }, field[TO_NODE](), report))
    assert.isUndefined(field[VALUE_FOR]({ isPaid: 2 }, field[TO_NODE](), report))
    assert.deepEqual(reasons, ['expected a boolean, got "yes"', 'expected a boolean, got 2'])
  })

  test('report a field missing from the record', ({ assert }) => {
    const field = fields.boolean('isPaid')
    const { report, reasons } = collectDefects()

    assert.isUndefined(field[VALUE_FOR]({}, field[TO_NODE](), report))
    assert.deepEqual(reasons, ['the field is missing from the record'])
  })
})

test.group('Field | boolean | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('active')).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
  })

  test('emit a node assignable to the protocol type', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('active')[TO_NODE]()).toExtend<BooleanField>()
  })

  test('reject a variant outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a Summary role variant of a boolean
    fields.boolean('active', { summaryVariant: 'bogus' })
    // @ts-expect-error 'badge' is not an Input role variant of a boolean
    fields.boolean('active', { inputVariant: 'badge' })
  })
})

test.group('Field | boolean | clone', () => {
  test('copy the full configuration', ({ assert }) => {
    const source = fields.boolean('verified', { label: 'Verified', summaryVariant: 'check' })

    assert.deepEqual(source.clone()[TO_NODE](), source[TO_NODE]())
  })

  test('detach the configured copy from the source', ({ assert }) => {
    const source = fields.boolean('verified', { summaryVariant: 'check' })
    const copy = source.configure({ summaryVariant: 'badge' })

    assert.equal(source[TO_NODE]().summaryVariant, 'check')
    assert.equal(copy[TO_NODE]().summaryVariant, 'badge')
  })
})
