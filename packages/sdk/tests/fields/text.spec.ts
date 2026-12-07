/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { TextField } from '@usebacklit/protocol'

import { collectDefects } from '../helpers/defects.ts'
import type {} from '../helpers/brand_tone.ts'
import {
  builtinRemappers,
  E_MISSING_FIELD_REMAPPER,
  fields,
  remappers,
  NODE_FOR,
  VALUE_FOR,
  type TextFieldBuilder,
  type FieldBuilderContract,
} from '../../src/main.ts'

test.group('Field | text | node', () => {
  test('produce a node in the role that the block asks for', ({ assert }) => {
    const node = fields
      .text('plan', {
        label: 'Plan',
        description: 'Current subscription plan',
        summaryVariant: 'badge',
        detailVariant: 'indicator',
        inputVariant: 'textarea',
        tone: 'info',
      })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'text',
      name: 'plan',
      label: 'Plan',
      description: 'Current subscription plan',
      tone: 'info',
      role: 'summary',
      variant: 'badge',
    })
  })

  test('use the variant option of the {role} role')
    .with([
      { role: 'summary', variant: 'badge' },
      { role: 'detail', variant: 'indicator' },
      { role: 'input', variant: 'textarea' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const field = fields.text('plan', {
        summaryVariant: 'badge',
        detailVariant: 'indicator',
        inputVariant: 'textarea',
      })

      assert.equal(field[NODE_FOR]({ role }).variant, variant)
    })

  test('use the default variant {variant} of the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      assert.equal(fields.text('name')[NODE_FOR]({ role }).variant, variant)
    })

  test('default the label to an empty string, and omit unset description and tone', ({
    assert,
  }) => {
    assert.deepEqual(fields.text('name')[NODE_FOR]({ role: 'summary' }), {
      kind: 'text',
      name: 'name',
      label: '',
      role: 'summary',
      variant: 'plain',
    })
  })

  test('keep a fixed tone on the node for {variant} in the {role} role')
    .with([
      { role: 'summary', variant: 'badge' },
      { role: 'summary', variant: 'indicator' },
      { role: 'detail', variant: 'badge' },
      { role: 'detail', variant: 'indicator' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const field = fields.text('status', {
        tone: 'success',
        summaryVariant: variant,
        detailVariant: variant,
      })

      assert.equal(field[NODE_FOR]({ role }).tone, 'success')
    })

  test('omit a fixed tone on the node for {variant} in the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
      { role: 'input', variant: 'textarea' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const field = fields.text('status', {
        tone: 'success',
        summaryVariant: 'plain',
        detailVariant: 'plain',
        inputVariant: variant === 'textarea' ? 'textarea' : 'input',
      })

      assert.notProperty(field[NODE_FOR]({ role }), 'tone')
    })
})

test.group('Field | text | fallback role', (group) => {
  group.each.setup(() => {
    // @ts-expect-error the test removes the text remapper of the detail role
    remappers.registerRole('detail', { boolean: builtinRemappers.detail.boolean })
    return () => remappers.registerRole('detail', builtinRemappers.detail)
  })

  test('emit the node in the fallback role when the kind has no remapper in the role', ({
    assert,
  }) => {
    const node = fields
      .text('name', { detailVariant: 'badge' })
      [NODE_FOR]({ role: 'detail', fallbackRole: 'summary' })

    assert.equal(node.role, 'summary')
    assert.equal(node.variant, 'plain')
  })

  test('throw when the kind has no remapper in the role and no fallback role is given', ({
    assert,
  }) => {
    assert.throws(() => fields.text('name')[NODE_FOR]({ role: 'detail' }), E_MISSING_FIELD_REMAPPER)
  })
})

test.group('Field | text | value', () => {
  test('normalize "{label}" to {expected} in the {role} role')
    .with([
      { label: 'string', raw: 'Ada', expected: 'Ada', role: 'summary' },
      { label: 'empty string', raw: '', expected: '', role: 'detail' },
      { label: 'integer', raw: 42, expected: '42', role: 'summary' },
      { label: 'float', raw: 3.14, expected: '3.14', role: 'detail' },
      { label: 'zero', raw: 0, expected: '0', role: 'input' },
      { label: 'bigint', raw: 9007199254740993n, expected: '9007199254740993', role: 'summary' },
      { label: 'null', raw: null, expected: null, role: 'summary' },
      { label: 'undefined', raw: undefined, expected: null, role: 'input' },
    ] as const)
    .run(({ assert }, { raw, expected, role }) => {
      const field = fields.text('name')
      const { report, reasons } = collectDefects()

      assert.strictEqual(
        field[VALUE_FOR]({ name: raw }, field[NODE_FOR]({ role }), report),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('report a value that cannot be normalized to a string')
    .with([
      { raw: { a: 1 }, reason: 'expected a string, got {"a":1}' },
      { raw: true, reason: 'expected a string, got true' },
      { raw: ['a'], reason: 'expected a string, got ["a"]' },
      { raw: Number.NaN, reason: 'expected a string, got NaN' },
      { raw: Number.POSITIVE_INFINITY, reason: 'expected a string, got Infinity' },
    ])
    .run(({ assert }, { raw, reason }) => {
      const field = fields.text('name')
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ name: raw }, node, report))
      assert.deepEqual(reasons, [reason])
    })

  test('report a missing key as a defect in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields.text('name')
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({}, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, ['the field is missing from the record'])
    })

  test('normalize a missing key to null in the input role', ({ assert }) => {
    const field = fields.text('name')
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, field[NODE_FOR]({ role: 'input' }), report))
    assert.deepEqual(reasons, [])
  })
})

test.group('Field | text | configure callbacks', () => {
  test('wrap the value with its tone for {variant} in the {role} role')
    .with([
      { role: 'summary', variant: 'badge' },
      { role: 'summary', variant: 'indicator' },
      { role: 'detail', variant: 'badge' },
      { role: 'detail', variant: 'indicator' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const field = fields
        .text('status', { summaryVariant: variant, detailVariant: variant })
        .configure((row: { status: string }) => ({
          tone: row.status === 'paid' ? 'success' : 'warning',
        }))
      const node = field[NODE_FOR]({ role })
      const { report } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ status: 'paid' }, node, report), {
        value: 'paid',
        tone: 'success',
      })
    })

  test('omit the tone but still run the callback for {variant} in the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
      { role: 'input', variant: 'textarea' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      let calledWith: unknown
      const field = fields
        .text('status', {
          summaryVariant: 'plain',
          detailVariant: 'plain',
          inputVariant: variant === 'textarea' ? 'textarea' : 'input',
        })
        .configure((row: { status: string }) => {
          calledWith = row
          return { tone: 'success' }
        })
      const node = field[NODE_FOR]({ role })
      const { report } = collectDefects()
      const record = { status: 'paid' }

      assert.strictEqual(field[VALUE_FOR](record, node, report), 'paid')
      assert.strictEqual(calledWith, record)
    })

  test('keep the plain string when a callback returns no tone', ({ assert }) => {
    const field = fields.text('status', { summaryVariant: 'badge' }).configure(() => ({}))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ status: 'paid' }, node, report), 'paid')
  })

  test('run callbacks in order so a later callback wins', ({ assert }) => {
    const order: string[] = []
    const field = fields
      .text('status', { summaryVariant: 'badge' })
      .configure(() => {
        order.push('first')
        return { tone: 'info' }
      })
      .configure(() => {
        order.push('second')
        return { tone: 'danger' }
      })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ status: 'overdue' }, node, report), {
      value: 'overdue',
      tone: 'danger',
    })
    assert.deepEqual(order, ['first', 'second'])
  })

  test('keep null when the value is null even if a callback returns a tone', ({ assert }) => {
    const field = fields
      .text('status', { summaryVariant: 'badge' })
      .configure(() => ({ tone: 'info' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.isNull(field[VALUE_FOR]({ status: null }, node, report))
  })
})

test.group('Field | text | types', () => {
  test('preserve the field name as a literal', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('name')).toEqualTypeOf<TextFieldBuilder<'name'>>()
  })

  test('emit a node assignable to the protocol type', ({ expectTypeOf }) => {
    expectTypeOf(fields.text('name')[NODE_FOR]({ role: 'summary' })).toExtend<TextField>()
  })

  test('accept the rows of the field in VALUE_FOR, and refuse other rows', () => {
    type Order = { status: string }
    const field: FieldBuilderContract<'status', string, Order> = fields
      .text('status', { summaryVariant: 'badge' })
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : 'neutral' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    field[VALUE_FOR]({ status: 'paid' }, node, report)
    // @ts-expect-error a customer is not the row of this field
    field[VALUE_FOR]({ name: 'Ada' }, node, report)
  })

  test('reject a variant outside the allowed union', () => {
    // @ts-expect-error 'bogus' is not a Summary role variant of a text field
    fields.text('name', { summaryVariant: 'bogus' })
    // @ts-expect-error 'badge' is not an Input role variant of a text field
    fields.text('name', { inputVariant: 'badge' })
  })

  test('accept a tone merged into Tones and reject an undeclared tone', () => {
    fields.text('plan', { tone: 'brand' })
    fields.text('plan').configure(() => ({ tone: 'brand' }))

    // @ts-expect-error 'unknown' is not a registered tone
    fields.text('plan', { tone: 'unknown' })
    // @ts-expect-error 'unknown' is not a registered tone
    fields.text('plan').configure(() => ({ tone: 'unknown' }))
  })
})

test.group('Field | text | clone', () => {
  test('copy the full configuration and callbacks', ({ assert }) => {
    const source = fields
      .text('status', { label: 'Status', summaryVariant: 'badge', tone: 'info' })
      .configure(() => ({ tone: 'success' }))
    const copy = source.clone()
    const node = copy[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(node, source[NODE_FOR]({ role: 'summary' }))
    assert.deepEqual(copy[VALUE_FOR]({ status: 'paid' }, node, report), {
      value: 'paid',
      tone: 'success',
    })
  })

  test('detach the configured copy from the source', ({ assert }) => {
    const source = fields.text('status', { summaryVariant: 'badge', tone: 'info' })
    const copy = source.configure({ tone: 'danger' }).configure(() => ({ tone: 'warning' }))
    const sourceNode = source[NODE_FOR]({ role: 'summary' })
    const copyNode = copy[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.equal(sourceNode.tone, 'info')
    assert.equal(copyNode.tone, 'danger')
    assert.strictEqual(source[VALUE_FOR]({ status: 'open' }, sourceNode, report), 'open')
    assert.deepEqual(copy[VALUE_FOR]({ status: 'open' }, copyNode, report), {
      value: 'open',
      tone: 'warning',
    })
  })
})
