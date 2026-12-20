/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { InvalidArgumentsException, RuntimeException } from '@poppinss/exception'
import type { Field } from '@usebacklit/protocol'

import { collectDefects } from './helpers/defects.ts'
import { builtinRemappers, fields, FieldRemappers } from '../src/main.ts'
import { NODE_FOR } from '../src/symbols.ts'

test.group('Field remappers', () => {
  test('use the custom boolean remapper when registering the detail role', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[NODE_FOR]({ role: 'detail' })

    registry.registerRole('detail', {
      boolean: { remap: (value) => (value === 'Y' ? true : null), defaultVariant: 'check' },
      text: builtinRemappers.detail.text,
      number: builtinRemappers.detail.number,
    })

    assert.isTrue(registry.remapField(node, { isPaid: 'Y' }, () => {}))
  })

  test('replace the summary boolean remapper and keep the detail boolean remapper', ({
    assert,
  }) => {
    const registry = new FieldRemappers()

    registry.registerRemappers('summary', {
      boolean: {
        remap: (_value, field, record, fieldRegistry) => ({
          name: field.name,
          record,
          isExpectedRegistry: fieldRegistry === registry,
        }),
        defaultVariant: 'check',
      },
    })

    const summary = fields.boolean('isPaid')[NODE_FOR]({ role: 'summary' })
    const detail = fields.boolean('isPaid')[NODE_FOR]({ role: 'detail' })

    assert.deepEqual(
      registry.remapField(summary, { isPaid: 1 }, () => {}),
      {
        name: 'isPaid',
        record: { isPaid: 1 },
        isExpectedRegistry: true,
      }
    )
    assert.isTrue(registry.remapField(detail, { isPaid: 1 }, () => {}))
  })

  test('normalize additional values and delegate the rest to the built-in remapper', ({
    assert,
  }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()
    const stored: Record<string, boolean> = { t: true, f: false }
    const builtin = builtinRemappers.summary.boolean

    registry.registerRemappers('summary', {
      boolean: {
        ...builtin,
        remap: (value, field, record, fieldRegistry, reportDefect) =>
          builtin.remap(
            typeof value === 'string' ? (stored[value] ?? value) : value,
            field,
            record,
            fieldRegistry,
            reportDefect
          ),
      },
    })

    assert.isTrue(registry.remapField(node, { isPaid: 't' }, report))
    assert.isFalse(registry.remapField(node, { isPaid: 0 }, report))
    assert.isUndefined(registry.remapField(node, { isPaid: 'yes' }, report))
    assert.deepEqual(reasons, ['expected a boolean, got "yes"'])
  })

  test('ignore undefined entries in registerRemappers', ({ assert }) => {
    const registry = new FieldRemappers()
    const before = registry.get('summary', 'boolean')

    // @ts-expect-error -- exactOptionalPropertyTypes rejects explicit undefined, guard it at runtime
    registry.registerRemappers('summary', { boolean: undefined })

    assert.strictEqual(registry.get('summary', 'boolean'), before)
  })

  test('reject remappers for an unregistered role', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.throws(
      // @ts-expect-error 'print' is not a field role
      () => registry.registerRemappers('print', {}),
      InvalidArgumentsException,
      'Cannot register remappers for field role "print". Register the complete role first with ' +
        'remappers.registerRole().'
    )
  })
})

test.group('Field remappers | lookup', () => {
  test('return checkbox as the default variant for boolean inputs', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.equal(registry.get('input', 'boolean')?.defaultVariant, 'checkbox')
  })

  test('return null when no remapper matches the field kind and role', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.isNull(registry.get('summary', 'rating'))
    assert.isNull(registry.get('summary', 'toString'))
  })

  test('return the matching remapper from getOrFail', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.strictEqual(
      registry.getOrFail('summary', 'boolean', 'isPaid'),
      registry.get('summary', 'boolean')
    )
  })

  test('throw from getOrFail when no remapper matches the field kind and role', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.throws(
      () => registry.getOrFail('summary', 'rating', 'stars'),
      RuntimeException,
      'No remapper for role "summary" and field kind "rating" (field "stars"). Register one ' +
        'with remappers.registerRole() or remappers.registerRemappers().'
    )
  })

  test('throw when the registry cannot remap a node in its role', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = {
      kind: 'rating',
      name: 'stars',
      label: 'Stars',
      role: 'summary',
    } as unknown as Field

    assert.throws(
      () => registry.remapField(node, { stars: 4 }, () => {}),
      RuntimeException,
      'No remapper for role "summary" and field kind "rating" (field "stars"). Register one ' +
        'with remappers.registerRole() or remappers.registerRemappers().'
    )
  })
})
