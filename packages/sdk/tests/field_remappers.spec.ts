/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Field } from '@usebacklit/protocol'

import { collectDefects } from './helpers/defects.ts'
import {
  builtinRemappers,
  fields,
  FieldRemappers,
  NODE_FOR,
  E_MISSING_FIELD_REMAPPER,
  E_UNKNOWN_FIELD_REMAPPER_ROLE,
} from '../src/main.ts'

test.group('Field remappers', () => {
  test('replace the complete map of a role', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[NODE_FOR]({ role: 'detail' })
    const { report } = collectDefects()

    registry.registerRole('detail', {
      boolean: { remap: (value) => (value === 'Y' ? true : null), defaultVariant: 'check' },
      text: builtinRemappers.detail.text,
      number: builtinRemappers.detail.number,
    })

    assert.isTrue(registry.remapField(node, { isPaid: 'Y' }, 'Y', report))
  })

  test('replace one remapper of a role and keep the others', ({ assert }) => {
    const registry = new FieldRemappers()
    const { report } = collectDefects()

    registry.registerRemappers('summary', {
      boolean: {
        remap: (_value, field, record, parent) => ({
          name: field.name,
          record,
          sameParent: parent === registry,
        }),
        defaultVariant: 'check',
      },
    })

    const summary = fields.boolean('isPaid')[NODE_FOR]({ role: 'summary' })
    const detail = fields.boolean('isPaid')[NODE_FOR]({ role: 'detail' })

    assert.deepEqual(registry.remapField(summary, { isPaid: 1 }, 1, report), {
      name: 'isPaid',
      record: { isPaid: 1 },
      sameParent: true,
    })
    assert.isTrue(registry.remapField(detail, { isPaid: 1 }, 1, report))
  })

  test('normalize new stored values and hand the others to the built-in remapper', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()
    const stored: Record<string, boolean> = { t: true, f: false }
    const builtin = builtinRemappers.summary.boolean

    registry.registerRemappers('summary', {
      boolean: {
        ...builtin,
        remap: (value, field, record, parent, defect) =>
          builtin.remap(
            typeof value === 'string' ? (stored[value] ?? value) : value,
            field,
            record,
            parent,
            defect
          ),
      },
    })

    assert.isTrue(registry.remapField(node, { isPaid: 't' }, 't', report))
    assert.isFalse(registry.remapField(node, { isPaid: 0 }, 0, report))
    assert.isUndefined(registry.remapField(node, { isPaid: 'yes' }, 'yes', report))
    assert.deepEqual(reasons, ['expected a boolean, got "yes"'])
  })

  test('refuse remappers for a role that is not registered', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.throws(
      // @ts-expect-error 'print' is not a field role
      () => registry.registerRemappers('print', {}),
      E_UNKNOWN_FIELD_REMAPPER_ROLE
    )
  })
})

test.group('Field remappers | lookup', () => {
  test('return the remapper and the default variant of a kind in a role', ({ assert }) => {
    const registry = new FieldRemappers()

    assert.equal(registry.get('input', 'boolean')?.defaultVariant, 'checkbox')
    assert.isUndefined(registry.get('summary', 'rating'))
  })

  test('throw when a node has a role with no remapper for its kind', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = {
      kind: 'rating',
      name: 'stars',
      label: 'Stars',
      role: 'summary',
    } as unknown as Field
    const { report } = collectDefects()

    assert.throws(
      () => registry.remapField(node, { stars: 4 }, 4, report),
      E_MISSING_FIELD_REMAPPER
    )
  })
})
