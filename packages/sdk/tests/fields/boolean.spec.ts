/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { BooleanField } from '@usebacklit/protocol'

import { collectDefects } from '../helpers/defects.ts'
import {
  builtinRemappers,
  E_MISSING_FIELD_REMAPPER,
  fields,
  remappers,
  NODE_FOR,
  VALUE_FOR,
  BooleanFieldBuilder,
  type FieldBuilderContract,
} from '../../src/main.ts'

test.group('Field | boolean | node', () => {
  test('produce a node in the role that the block asks for', ({ assert }) => {
    const node = fields
      .boolean('verified', {
        label: 'Verified',
        description: 'Checked by the team',
        summaryVariant: 'badge',
        detailVariant: 'check',
        inputVariant: 'toggle',
      })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'boolean',
      name: 'verified',
      label: 'Verified',
      description: 'Checked by the team',
      role: 'summary',
      variant: 'badge',
    })
  })

  test('use the variant option of the {role} role')
    .with([
      { role: 'summary', variant: 'badge' },
      { role: 'detail', variant: 'check' },
      { role: 'input', variant: 'toggle' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const field = fields.boolean('verified', {
        summaryVariant: 'badge',
        detailVariant: 'check',
        inputVariant: 'toggle',
      })

      assert.equal(field[NODE_FOR]({ role }).variant, variant)
    })

  test('use the default variant {variant} of the {role} role')
    .with([
      { role: 'summary', variant: 'check' },
      { role: 'detail', variant: 'check' },
      { role: 'input', variant: 'checkbox' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      assert.equal(fields.boolean('active')[NODE_FOR]({ role }).variant, variant)
    })

  test('default the label to an empty string, and omit an unset description', ({ assert }) => {
    assert.deepEqual(fields.boolean('active')[NODE_FOR]({ role: 'summary' }), {
      kind: 'boolean',
      name: 'active',
      label: '',
      role: 'summary',
      variant: 'check',
    })
  })
})

test.group('Field | boolean | fallback role', (group) => {
  group.each.setup(() => {
    // @ts-expect-error the test removes the boolean remapper of the detail role
    remappers.registerRole('detail', {})
    return () => remappers.registerRole('detail', builtinRemappers.detail)
  })

  test('emit the node in the fallback role when the kind has no remapper in the role', ({
    assert,
  }) => {
    const node = fields
      .boolean('isPaid', { detailVariant: 'badge' })
      [NODE_FOR]({ role: 'detail', fallbackRole: 'summary' })

    assert.equal(node.role, 'summary')
    assert.equal(node.variant, 'check')
  })

  test('throw when the kind has no remapper in the role and no fallback role is given', ({
    assert,
  }) => {
    assert.throws(
      () => fields.boolean('isPaid')[NODE_FOR]({ role: 'detail' }),
      E_MISSING_FIELD_REMAPPER
    )
  })

  test('throw when the kind has no remapper in the role nor in the fallback role', ({ assert }) => {
    assert.throws(
      () => fields.boolean('isPaid')[NODE_FOR]({ role: 'detail', fallbackRole: 'detail' }),
      E_MISSING_FIELD_REMAPPER
    )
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
        field[VALUE_FOR]({ isPaid: raw }, field[NODE_FOR]({ role }), report),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('report a value that is not a boolean', ({ assert }) => {
    const field = fields.boolean('isPaid')
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.isUndefined(field[VALUE_FOR]({ isPaid: 'yes' }, node, report))
    assert.isUndefined(field[VALUE_FOR]({ isPaid: 2 }, node, report))
    assert.deepEqual(reasons, ['expected a boolean, got "yes"', 'expected a boolean, got 2'])
  })

  test('report a missing key as a defect in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields.boolean('isPaid')
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({}, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, ['the field is missing from the record'])
    })

  test('normalize a missing key to null in the input role', ({ assert }) => {
    const field = fields.boolean('isPaid')
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, field[NODE_FOR]({ role: 'input' }), report))
    assert.deepEqual(reasons, [])
  })
})

test.group('Field | boolean | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('active')).toEqualTypeOf<BooleanFieldBuilder<'active'>>()
  })

  test('emit a node assignable to the protocol type', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('active')[NODE_FOR]({ role: 'summary' })).toExtend<BooleanField>()
  })

  test('accept the rows of the field in VALUE_FOR, and refuse other rows', () => {
    type Order = { isPaid: boolean }
    const field: FieldBuilderContract<'isPaid', unknown, Order> = new BooleanFieldBuilder<
      'isPaid',
      Order
    >('isPaid')
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    field[VALUE_FOR]({ isPaid: true }, node, report)
    // @ts-expect-error a customer is not the row of this field
    field[VALUE_FOR]({ name: 'Ada' }, node, report)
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
    const source = fields.boolean('verified', { label: 'Verified', summaryVariant: 'badge' })

    assert.deepEqual(
      source.clone()[NODE_FOR]({ role: 'summary' }),
      source[NODE_FOR]({ role: 'summary' })
    )
  })

  test('detach the configured copy from the source', ({ assert }) => {
    const source = fields.boolean('verified', { summaryVariant: 'check' })
    const copy = source.configure({ summaryVariant: 'badge' })

    assert.equal(source[NODE_FOR]({ role: 'summary' }).variant, 'check')
    assert.equal(copy[NODE_FOR]({ role: 'summary' }).variant, 'badge')
  })
})
