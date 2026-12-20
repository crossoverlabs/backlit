/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { RuntimeException } from '@poppinss/exception'

import { collectDefects } from '../helpers/defects.ts'
import { builtinRemappers, fields, remappers } from '../../src/main.ts'
import { NODE_FOR, VALUE_FOR } from '../../src/symbols.ts'

test.group('Field | text | node', () => {
  test('build the field node for the requested role', ({ assert }) => {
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

  test('use the configured variant for the {role} role')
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

  test('default to the {variant} variant in the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      assert.equal(fields.text('name')[NODE_FOR]({ role }).variant, variant)
    })

  test('default the label to an empty string and omit unset description and tone', ({ assert }) => {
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
      { role: 'summary', variant: 'plain', options: { summaryVariant: 'plain' } },
      { role: 'detail', variant: 'plain', options: { detailVariant: 'plain' } },
      { role: 'input', variant: 'input', options: { inputVariant: 'input' } },
      { role: 'input', variant: 'textarea', options: { inputVariant: 'textarea' } },
    ] as const)
    .run(({ assert }, { role, options }) => {
      const field = fields.text('status', { tone: 'success', ...options })

      assert.notProperty(field[NODE_FOR]({ role }), 'tone')
    })
})

test.group('Field | text | fallback role', (group) => {
  group.each.setup(() => {
    // @ts-expect-error the test removes the text remapper of the detail role
    remappers.registerRole('detail', { boolean: builtinRemappers.detail.boolean })
    return () => remappers.registerRole('detail', builtinRemappers.detail)
  })

  test('use the fallback role when the requested role lacks a remapper', ({ assert }) => {
    const node = fields
      .text('name', { detailVariant: 'badge' })
      [NODE_FOR]({ role: 'detail', fallbackRole: 'summary' })

    assert.equal(node.role, 'summary')
    assert.equal(node.variant, 'plain')
  })

  test('throw when the requested role lacks a remapper and no fallback is set', ({ assert }) => {
    assert.throws(
      () => fields.text('name')[NODE_FOR]({ role: 'detail' }),
      RuntimeException,
      'No remapper for role "detail" and field kind "text" (field "name"). Register one ' +
        'with remappers.registerRole() or remappers.registerRemappers().'
    )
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

  test('read a value from a prototype getter in display roles', ({ assert }) => {
    class User {
      get name() {
        return 'Ada'
      }
    }
    const field = fields.text('name')
    const { report, reasons } = collectDefects()

    assert.equal(field[VALUE_FOR](new User(), field[NODE_FOR]({ role: 'summary' }), report), 'Ada')
    assert.deepEqual(reasons, [])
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

      assert.deepEqual(
        field[VALUE_FOR]({ status: 'paid' }, node, () => undefined),
        {
          value: 'paid',
          tone: 'success',
        }
      )
    })

  test('omit the tone but still run the callback for {variant} in the {role} role')
    .with([
      { role: 'summary', variant: 'plain', options: { summaryVariant: 'plain' } },
      { role: 'detail', variant: 'plain', options: { detailVariant: 'plain' } },
      { role: 'input', variant: 'input', options: { inputVariant: 'input' } },
      { role: 'input', variant: 'textarea', options: { inputVariant: 'textarea' } },
    ] as const)
    .run(({ assert }, { role, options }) => {
      let configuredRow: unknown
      const field = fields.text('status', options).configure((row: { status: string }) => {
        configuredRow = row
        return { tone: 'success' }
      })
      const node = field[NODE_FOR]({ role })
      const record = { status: 'paid' }

      assert.strictEqual(
        field[VALUE_FOR](record, node, () => undefined),
        'paid'
      )
      assert.strictEqual(configuredRow, record)
    })

  test('keep the plain string when a callback returns no tone', ({ assert }) => {
    const field = fields.text('status', { summaryVariant: 'badge' }).configure(() => ({}))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.strictEqual(
      field[VALUE_FOR]({ status: 'paid' }, node, () => undefined),
      'paid'
    )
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

    assert.deepEqual(
      field[VALUE_FOR]({ status: 'overdue' }, node, () => undefined),
      {
        value: 'overdue',
        tone: 'danger',
      }
    )
    assert.deepEqual(order, ['first', 'second'])
  })

  test('preserve null even when a callback supplies a tone', ({ assert }) => {
    const field = fields
      .text('status', { summaryVariant: 'badge' })
      .configure(() => ({ tone: 'info' }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.isNull(field[VALUE_FOR]({ status: null }, node, () => undefined))
  })
})

test.group('Field | text | clone', () => {
  test('copy the full configuration and callbacks', ({ assert }) => {
    const source = fields
      .text('status', { label: 'Status', summaryVariant: 'badge', tone: 'info' })
      .configure(() => ({ tone: 'success' }))
    const copy = source.clone()
    const node = copy[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, source[NODE_FOR]({ role: 'summary' }))
    assert.deepEqual(
      copy[VALUE_FOR]({ status: 'paid' }, node, () => undefined),
      {
        value: 'paid',
        tone: 'success',
      }
    )
  })

  test('keep the original field unchanged when configuring a copy', ({ assert }) => {
    const source = fields.text('status', { summaryVariant: 'badge', tone: 'info' })
    const copy = source.configure({ tone: 'danger' }).configure(() => ({ tone: 'warning' }))
    const sourceNode = source[NODE_FOR]({ role: 'summary' })
    const copyNode = copy[NODE_FOR]({ role: 'summary' })

    assert.equal(sourceNode.tone, 'info')
    assert.equal(copyNode.tone, 'danger')
    assert.strictEqual(
      source[VALUE_FOR]({ status: 'open' }, sourceNode, () => undefined),
      'open'
    )
    assert.deepEqual(
      copy[VALUE_FOR]({ status: 'open' }, copyNode, () => undefined),
      {
        value: 'open',
        tone: 'warning',
      }
    )
  })
})
