/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { TO_NODE } from '../src/symbols.ts'
import { fields } from '../src/builders/fields/main.ts'
import { fieldsRemappers } from '../src/fields_remapper.ts'
import { ORG_TARGET, remap, ROLE_OPTIONS } from './helpers.ts'

const textNode = fields.text('t')[TO_NODE]()
const numberNode = fields.number('n')[TO_NODE]()
const booleanNode = fields.boolean('b')[TO_NODE]()
const dateNode = fields.date('d')[TO_NODE]()
const enumOne = fields.enum('e', ROLE_OPTIONS)[TO_NODE]()
const enumMany = fields.enum('e', ROLE_OPTIONS).useCardinality('many')[TO_NODE]()
const enumNumeric = fields.enum('e', [{ value: '1', label: 'One' }])[TO_NODE]()
const refOne = fields.ref('r', ORG_TARGET)[TO_NODE]()
const refMany = fields.ref('r', ORG_TARGET).useCardinality('many')[TO_NODE]()
const hasOne = fields.has('h', ORG_TARGET)[TO_NODE]()
const hasMany = fields.has('h', ORG_TARGET).useCardinality('many')[TO_NODE]()

test.group('Remapper | text', () => {
  test('pass a string through unchanged', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.text, 'hello', textNode).result, 'hello')
  })

  test('stringify a finite number and a bigint', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.text, 42, textNode).result, '42')
    assert.equal(remap(fieldsRemappers.text, 10n, textNode).result, '10')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(fieldsRemappers.text, null, textNode).result)
    assert.isNull(remap(fieldsRemappers.text, undefined, textNode).result)
  })

  test('defect on a non-finite number, a boolean and an object', ({ assert }) => {
    assert.isUndefined(remap(fieldsRemappers.text, Number.POSITIVE_INFINITY, textNode).result)
    assert.include(remap(fieldsRemappers.text, true, textNode).reason, 'boolean')
    assert.include(remap(fieldsRemappers.text, {}, textNode).reason, 'object')
  })
})

test.group('Remapper | number', () => {
  test('pass a finite number through unchanged', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.number, 42, numberNode).result, 42)
  })

  test('parse a fully numeric string', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.number, '42.50', numberNode).result, 42.5)
  })

  test('widen a safe bigint but defect on an unsafe one', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.number, 10n, numberNode).result, 10)
    assert.include(remap(fieldsRemappers.number, 2n ** 53n + 1n, numberNode).reason, 'safe integer')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(fieldsRemappers.number, null, numberNode).result)
    assert.isNull(remap(fieldsRemappers.number, undefined, numberNode).result)
  })

  test('defect on an empty or whitespace string', ({ assert }) => {
    assert.include(remap(fieldsRemappers.number, '', numberNode).reason, 'empty string')
    assert.isUndefined(remap(fieldsRemappers.number, '   ', numberNode).result)
  })

  test('defect on a non-numeric string, NaN, a boolean and an array', ({ assert }) => {
    assert.include(remap(fieldsRemappers.number, 'hello', numberNode).reason, 'hello')
    assert.include(remap(fieldsRemappers.number, Number.NaN, numberNode).reason, 'finite')
    assert.include(remap(fieldsRemappers.number, true, numberNode).reason, 'boolean')
    assert.isUndefined(remap(fieldsRemappers.number, [], numberNode).result)
  })
})

test.group('Remapper | boolean', () => {
  test('pass booleans through unchanged', ({ assert }) => {
    assert.isTrue(remap(fieldsRemappers.boolean, true, booleanNode).result)
    assert.isFalse(remap(fieldsRemappers.boolean, false, booleanNode).result)
  })

  test('map 0 and 1 to booleans', ({ assert }) => {
    assert.isFalse(remap(fieldsRemappers.boolean, 0, booleanNode).result)
    assert.isTrue(remap(fieldsRemappers.boolean, 1, booleanNode).result)
  })

  test('parse truthy and falsy strings case-insensitively', ({ assert }) => {
    assert.isTrue(remap(fieldsRemappers.boolean, 'TRUE', booleanNode).result)
    assert.isTrue(remap(fieldsRemappers.boolean, '1', booleanNode).result)
    assert.isFalse(remap(fieldsRemappers.boolean, ' false ', booleanNode).result)
    assert.isFalse(remap(fieldsRemappers.boolean, '0', booleanNode).result)
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(fieldsRemappers.boolean, null, booleanNode).result)
    assert.isNull(remap(fieldsRemappers.boolean, undefined, booleanNode).result)
  })

  test('defect on an unrecognised string, a stray number and an object', ({ assert }) => {
    assert.include(remap(fieldsRemappers.boolean, 'yes', booleanNode).reason, 'yes')
    assert.isUndefined(remap(fieldsRemappers.boolean, 2, booleanNode).result)
    assert.isUndefined(remap(fieldsRemappers.boolean, {}, booleanNode).result)
  })
})

test.group('Remapper | date', () => {
  test('render a valid Date and an epoch number as ISO 8601', ({ assert }) => {
    const when = new Date('2026-07-17T00:00:00.000Z')
    assert.equal(remap(fieldsRemappers.date, when, dateNode).result, when.toISOString())
    assert.equal(remap(fieldsRemappers.date, 0, dateNode).result, new Date(0).toISOString())
  })

  test('parse a date string to ISO 8601', ({ assert }) => {
    assert.equal(
      remap(fieldsRemappers.date, '2026-07-17', dateNode).result,
      new Date('2026-07-17').toISOString()
    )
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(fieldsRemappers.date, null, dateNode).result)
    assert.isNull(remap(fieldsRemappers.date, undefined, dateNode).result)
  })

  test('defect on an invalid Date, an unparseable string and a boolean', ({ assert }) => {
    assert.include(remap(fieldsRemappers.date, new Date('nope'), dateNode).reason, 'invalid Date')
    assert.include(remap(fieldsRemappers.date, 'garbage', dateNode).reason, 'parseable')
    assert.include(remap(fieldsRemappers.date, true, dateNode).reason, 'boolean')
  })
})

test.group('Remapper | enum | one', () => {
  test('pass a known member through', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.enum, 'admin', enumOne).result, 'admin')
  })

  test('stringify a numeric member that matches an option', ({ assert }) => {
    assert.equal(remap(fieldsRemappers.enum, 1, enumNumeric).result, '1')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(fieldsRemappers.enum, null, enumOne).result)
    assert.isNull(remap(fieldsRemappers.enum, undefined, enumOne).result)
  })

  test('defect on a value that is not one of the options', ({ assert }) => {
    assert.include(remap(fieldsRemappers.enum, 'nope', enumOne).reason, 'allowed options')
    assert.isUndefined(remap(fieldsRemappers.enum, true, enumOne).result)
  })
})

test.group('Remapper | enum | many', () => {
  test('pass an array of known members through', ({ assert }) => {
    assert.deepEqual(remap(fieldsRemappers.enum, ['admin', 'user'], enumMany).result, [
      'admin',
      'user',
    ])
  })

  test('accept an empty array', ({ assert }) => {
    assert.deepEqual(remap(fieldsRemappers.enum, [], enumMany).result, [])
  })

  test('defect when any member is unknown', ({ assert }) => {
    assert.isUndefined(remap(fieldsRemappers.enum, ['admin', 'nope'], enumMany).result)
  })

  test('defect when the value is not an array', ({ assert }) => {
    assert.include(remap(fieldsRemappers.enum, 'admin', enumMany).reason, 'array of enum')
  })
})

test.group('Remapper | ref | one', () => {
  test('pass a record carrying both keys through', ({ assert }) => {
    const record = { id: 7, name: 'Acme' }
    assert.deepEqual(remap(fieldsRemappers.ref, record, refOne).result, record)
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(fieldsRemappers.ref, null, refOne).result)
    assert.isNull(remap(fieldsRemappers.ref, undefined, refOne).result)
  })

  test('defect when a required key is missing', ({ assert }) => {
    assert.include(remap(fieldsRemappers.ref, { id: 7 }, refOne).reason, 'missing')
  })

  test('defect on a non-object and on an array', ({ assert }) => {
    assert.include(remap(fieldsRemappers.ref, 'x', refOne).reason, 'related record object')
    assert.isUndefined(remap(fieldsRemappers.ref, [], refOne).result)
  })
})

test.group('Remapper | ref | many', () => {
  test('pass an array of valid records through', ({ assert }) => {
    const records = [{ id: 7, name: 'Acme' }]
    assert.deepEqual(remap(fieldsRemappers.ref, records, refMany).result, records)
  })

  test('defect when the value is not an array', ({ assert }) => {
    assert.include(remap(fieldsRemappers.ref, {}, refMany).reason, 'array of related')
  })

  test('defect when a member is not a record or misses a key', ({ assert }) => {
    assert.include(remap(fieldsRemappers.ref, ['x'], refMany).reason, 'related record object')
    assert.isUndefined(remap(fieldsRemappers.ref, [{ id: 7 }], refMany).result)
  })
})

test.group('Remapper | has', () => {
  test('coerce a single related record like a ref', ({ assert }) => {
    const record = { id: 7, name: 'Acme' }
    assert.deepEqual(remap(fieldsRemappers.has, record, hasOne).result, record)
    assert.include(remap(fieldsRemappers.has, { id: 7 }, hasOne).reason, 'missing')
    assert.isNull(remap(fieldsRemappers.has, null, hasOne).result)
  })

  test('coerce a collection of related records', ({ assert }) => {
    const records = [{ id: 7, name: 'Acme' }]
    assert.deepEqual(remap(fieldsRemappers.has, records, hasMany).result, records)
    assert.include(remap(fieldsRemappers.has, {}, hasMany).reason, 'array of related')
  })
})
