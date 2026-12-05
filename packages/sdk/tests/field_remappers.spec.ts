/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Field } from '@backlit/protocol'

import { collectDefects } from './helpers/defects.ts'
import {
  builtinRemappers,
  fields,
  FieldRemappers,
  TO_NODE,
  E_MISSING_FIELD_REMAPPER,
  E_UNKNOWN_FIELD_REMAPPER_ROLE,
} from '../src/main.ts'

test.group('Field remappers', () => {
  test('replace the complete map of a role', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[TO_NODE]()
    const { report } = collectDefects()

    registry.registerRole('detail', {
      boolean: (value) => (value === 'Y' ? true : null),
    })

    assert.isTrue(registry.remapField(node, { isPaid: 'Y' }, 'Y', 'detail', 'summary', report))
  })

  test('replace one remapper of a role and keep the others', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[TO_NODE]()
    const { report } = collectDefects()

    registry.registerRemappers('summary', {
      boolean: (_value, field, record, parent) => ({
        name: field.name,
        record,
        sameParent: parent === registry,
      }),
    })

    assert.deepEqual(registry.remapField(node, { isPaid: 1 }, 1, 'summary', 'summary', report), {
      name: 'isPaid',
      record: { isPaid: 1 },
      sameParent: true,
    })
    assert.isTrue(registry.remapField(node, { isPaid: 1 }, 1, 'detail', 'summary', report))
  })

  test('read new stored values and hand the others to the built-in remapper', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[TO_NODE]()
    const { report, reasons } = collectDefects()
    const stored: Record<string, boolean> = { t: true, f: false }

    registry.registerRemappers('summary', {
      boolean: (value, field, record, parent, defect) =>
        builtinRemappers.summary.boolean(
          typeof value === 'string' ? (stored[value] ?? value) : value,
          field,
          record,
          parent,
          defect
        ),
    })

    assert.isTrue(registry.remapField(node, { isPaid: 't' }, 't', 'summary', 'summary', report))
    assert.isFalse(registry.remapField(node, { isPaid: 0 }, 0, 'summary', 'summary', report))
    assert.isUndefined(
      registry.remapField(node, { isPaid: 'yes' }, 'yes', 'summary', 'summary', report)
    )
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

  test('report a role with no remapper for the kind and use the fallback role', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = fields.boolean('isPaid')[TO_NODE]()
    const { report, reasons } = collectDefects()

    // @ts-expect-error the test removes the boolean remapper of the detail role
    registry.registerRole('detail', {})

    assert.isTrue(registry.remapField(node, { isPaid: 1 }, 1, 'detail', 'summary', report))
    assert.deepEqual(reasons, [
      'role "detail" has no remapper for field kind "boolean"; using the "summary" fallback',
    ])
  })

  test('throw when the fallback role has no remapper for the kind', ({ assert }) => {
    const registry = new FieldRemappers()
    const node = { kind: 'rating', name: 'stars', label: 'Stars' } as unknown as Field
    const { report } = collectDefects()

    assert.throws(
      () => registry.remapField(node, { stars: 4 }, 4, 'summary', 'summary', report),
      E_MISSING_FIELD_REMAPPER
    )
  })
})
