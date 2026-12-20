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

test.group('Field | boolean | node', () => {
  test('build the field node for the requested role', ({ assert }) => {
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

  test('use the configured variant for the {role} role')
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

  test('default to the {variant} variant in the {role} role')
    .with([
      { role: 'summary', variant: 'check' },
      { role: 'detail', variant: 'check' },
      { role: 'input', variant: 'checkbox' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      assert.equal(fields.boolean('active')[NODE_FOR]({ role }).variant, variant)
    })

  test('default the label to an empty string and omit an unset description', ({ assert }) => {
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

  test('use the fallback role when the requested role lacks a remapper', ({ assert }) => {
    const node = fields
      .boolean('isPaid', { detailVariant: 'badge' })
      [NODE_FOR]({ role: 'detail', fallbackRole: 'summary' })

    assert.equal(node.role, 'summary')
    assert.equal(node.variant, 'check')
  })

  test('throw when the requested role lacks a remapper and no fallback is set', ({ assert }) => {
    assert.throws(
      () => fields.boolean('isPaid')[NODE_FOR]({ role: 'detail' }),
      RuntimeException,
      'No remapper for role "detail" and field kind "boolean" (field "isPaid"). Register one ' +
        'with remappers.registerRole() or remappers.registerRemappers().'
    )
  })

  test('throw when neither the requested role nor the fallback has a remapper', ({ assert }) => {
    assert.throws(
      () => fields.boolean('isPaid')[NODE_FOR]({ role: 'detail', fallbackRole: 'detail' }),
      RuntimeException,
      'No remapper for role "detail" and field kind "boolean" (field "isPaid"). Register one ' +
        'with remappers.registerRole() or remappers.registerRemappers().'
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

  test('report a non-boolean value as a defect')
    .with([
      { raw: 'yes', reason: 'expected a boolean, got "yes"' },
      { raw: 2, reason: 'expected a boolean, got 2' },
      { raw: 2n, reason: 'expected a boolean, got 2' },
      { raw: Number.NaN, reason: 'expected a boolean, got NaN' },
      { raw: Number.POSITIVE_INFINITY, reason: 'expected a boolean, got Infinity' },
      { raw: Symbol('flag'), reason: 'expected a boolean, got Symbol(flag)' },
    ])
    .run(({ assert }, { raw, reason }) => {
      const field = fields.boolean('isPaid')
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ isPaid: raw }, node, report))
      assert.deepEqual(reasons, [reason])
    })

  test('report a missing key as a defect in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields.boolean('isPaid')
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({}, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, ['the field is missing from the record'])
    })

  test('read a value from a prototype getter in display roles', ({ assert }) => {
    class Order {
      get isPaid() {
        return true
      }
    }
    const field = fields.boolean('isPaid')
    const { report, reasons } = collectDefects()

    assert.isTrue(field[VALUE_FOR](new Order(), field[NODE_FOR]({ role: 'summary' }), report))
    assert.deepEqual(reasons, [])
  })

  test('normalize a missing key to null in the input role', ({ assert }) => {
    const field = fields.boolean('isPaid')
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, field[NODE_FOR]({ role: 'input' }), report))
    assert.deepEqual(reasons, [])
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

  test('keep the original field unchanged when configuring a copy', ({ assert }) => {
    const source = fields.boolean('verified', { summaryVariant: 'check' })
    const copy = source.configure({ summaryVariant: 'badge' })

    assert.equal(source[NODE_FOR]({ role: 'summary' }).variant, 'check')
    assert.equal(copy[NODE_FOR]({ role: 'summary' }).variant, 'badge')
  })
})
