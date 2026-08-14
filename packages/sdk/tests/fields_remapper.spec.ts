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
import { ORG_LINK, ORG_REF, remap, ROLE_OPTIONS, createDisplayRemapperMap } from './helpers.ts'

const displayRemappers = createDisplayRemapperMap()

const textNode = fields.text('t')[TO_NODE]()
const numberNode = fields.number('n')[TO_NODE]()
const fixedCurrencyNode = fields
  .number('n', {
    displayVariant: { kind: 'currency', currency: 'USD' },
  })
  [TO_NODE]()
const recordCurrencyNode = fields
  .number('n', {
    displayVariant: { kind: 'currency', currencyKey: 'currencyCode' },
  })
  [TO_NODE]()
const booleanNode = fields.boolean('b')[TO_NODE]()
const dateNode = fields.date('d')[TO_NODE]()
const enumOne = fields.enum('e', ROLE_OPTIONS)[TO_NODE]()
const enumMany = fields.enum('e', ROLE_OPTIONS, { cardinality: 'many' })[TO_NODE]()
const enumNumeric = fields.enum('e', [{ value: '1', label: 'One' }])[TO_NODE]()
const refOne = fields.ref('r', ORG_REF.to, ORG_REF.displayKey)[TO_NODE]()
const refLinked = {
  ...fields.ref('r', ORG_REF.to, ORG_REF.displayKey, { displayVariant: ORG_LINK })[TO_NODE](),
  displayVariant: ORG_LINK[TO_NODE](),
}
const refMany = fields.ref('r', ORG_REF.to, ORG_REF.displayKey, { cardinality: 'many' })[TO_NODE]()
const hasOne = fields.has('h', ORG_REF.to, 'name')[TO_NODE]()
const hasMany = fields.has('h', ORG_REF.to, 'name', { cardinality: 'many' })[TO_NODE]()

test.group('Remapper | text', () => {
  test('pass a string through unchanged', ({ assert }) => {
    assert.equal(remap(displayRemappers.text, 'hello', textNode).result, 'hello')
  })

  test('stringify a finite number and a bigint', ({ assert }) => {
    assert.equal(remap(displayRemappers.text, 42, textNode).result, '42')
    assert.equal(remap(displayRemappers.text, 10n, textNode).result, '10')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.text, null, textNode).result)
    assert.isNull(remap(displayRemappers.text, undefined, textNode).result)
  })

  test('defect on a non-finite number, a boolean and an object', ({ assert }) => {
    assert.isUndefined(remap(displayRemappers.text, Number.POSITIVE_INFINITY, textNode).result)
    assert.include(remap(displayRemappers.text, true, textNode).reason, 'boolean')
    assert.include(remap(displayRemappers.text, {}, textNode).reason, 'object')
  })
})

test.group('Remapper | number', () => {
  test('pass a finite number through unchanged', ({ assert }) => {
    assert.equal(remap(displayRemappers.number, 42, numberNode).result, 42)
  })

  test('parse a fully numeric string', ({ assert }) => {
    assert.equal(remap(displayRemappers.number, '42.50', numberNode).result, 42.5)
  })

  test('attach a fixed currency code to the remapped value', ({ assert }) => {
    assert.deepEqual(remap(displayRemappers.number, '53.98', fixedCurrencyNode).result, {
      value: 53.98,
      currency: 'USD',
    })
  })

  test('read a currency code from the source record', ({ assert }) => {
    assert.deepEqual(
      remap(displayRemappers.number, '53.98', recordCurrencyNode, {
        n: '53.98',
        currencyCode: 'BRL',
      }).result,
      { value: 53.98, currency: 'BRL' }
    )
  })

  test('defect on a missing or invalid currency code', ({ assert }) => {
    assert.include(remap(displayRemappers.number, 10, recordCurrencyNode).reason, 'currencyCode')
    assert.include(
      remap(displayRemappers.number, 10, recordCurrencyNode, {
        n: 10,
        currencyCode: 'usd',
      }).reason,
      'uppercase'
    )
  })

  test('widen a safe bigint but defect on an unsafe one', ({ assert }) => {
    assert.equal(remap(displayRemappers.number, 10n, numberNode).result, 10)
    assert.include(
      remap(displayRemappers.number, 2n ** 53n + 1n, numberNode).reason,
      'safe integer'
    )
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.number, null, numberNode).result)
    assert.isNull(remap(displayRemappers.number, undefined, numberNode).result)
  })

  test('defect on an empty or whitespace string', ({ assert }) => {
    assert.include(remap(displayRemappers.number, '', numberNode).reason, 'empty string')
    assert.isUndefined(remap(displayRemappers.number, '   ', numberNode).result)
  })

  test('defect on a non-numeric string, NaN, a boolean and an array', ({ assert }) => {
    assert.include(remap(displayRemappers.number, 'hello', numberNode).reason, 'hello')
    assert.include(remap(displayRemappers.number, Number.NaN, numberNode).reason, 'finite')
    assert.include(remap(displayRemappers.number, true, numberNode).reason, 'boolean')
    assert.isUndefined(remap(displayRemappers.number, [], numberNode).result)
  })
})

test.group('Remapper | boolean', () => {
  test('pass booleans through unchanged', ({ assert }) => {
    assert.isTrue(remap(displayRemappers.boolean, true, booleanNode).result)
    assert.isFalse(remap(displayRemappers.boolean, false, booleanNode).result)
  })

  test('map 0 and 1 to booleans', ({ assert }) => {
    assert.isFalse(remap(displayRemappers.boolean, 0, booleanNode).result)
    assert.isTrue(remap(displayRemappers.boolean, 1, booleanNode).result)
  })

  test('parse truthy and falsy strings case-insensitively', ({ assert }) => {
    assert.isTrue(remap(displayRemappers.boolean, 'TRUE', booleanNode).result)
    assert.isTrue(remap(displayRemappers.boolean, '1', booleanNode).result)
    assert.isFalse(remap(displayRemappers.boolean, ' false ', booleanNode).result)
    assert.isFalse(remap(displayRemappers.boolean, '0', booleanNode).result)
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.boolean, null, booleanNode).result)
    assert.isNull(remap(displayRemappers.boolean, undefined, booleanNode).result)
  })

  test('defect on an unrecognised string, a stray number and an object', ({ assert }) => {
    assert.include(remap(displayRemappers.boolean, 'yes', booleanNode).reason, 'yes')
    assert.isUndefined(remap(displayRemappers.boolean, 2, booleanNode).result)
    assert.isUndefined(remap(displayRemappers.boolean, {}, booleanNode).result)
  })
})

test.group('Remapper | date', () => {
  test('render a valid Date and an epoch number as ISO 8601', ({ assert }) => {
    const when = new Date('2026-07-17T00:00:00.000Z')
    assert.equal(remap(displayRemappers.date, when, dateNode).result, when.toISOString())
    assert.equal(remap(displayRemappers.date, 0, dateNode).result, new Date(0).toISOString())
  })

  test('parse a date string to ISO 8601', ({ assert }) => {
    assert.equal(
      remap(displayRemappers.date, '2026-07-17', dateNode).result,
      new Date('2026-07-17').toISOString()
    )
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.date, null, dateNode).result)
    assert.isNull(remap(displayRemappers.date, undefined, dateNode).result)
  })

  test('defect on an invalid Date, an unparseable string and a boolean', ({ assert }) => {
    assert.include(remap(displayRemappers.date, new Date('nope'), dateNode).reason, 'invalid Date')
    assert.include(remap(displayRemappers.date, 'garbage', dateNode).reason, 'parseable')
    assert.include(remap(displayRemappers.date, true, dateNode).reason, 'boolean')
  })
})

test.group('Remapper | enum | one', () => {
  test('pass a known member through', ({ assert }) => {
    assert.equal(remap(displayRemappers.enum, 'admin', enumOne).result, 'admin')
  })

  test('stringify a numeric member that matches an option', ({ assert }) => {
    assert.equal(remap(displayRemappers.enum, 1, enumNumeric).result, '1')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.enum, null, enumOne).result)
    assert.isNull(remap(displayRemappers.enum, undefined, enumOne).result)
  })

  test('defect on a value that is not one of the options', ({ assert }) => {
    assert.include(remap(displayRemappers.enum, 'nope', enumOne).reason, 'allowed options')
    assert.isUndefined(remap(displayRemappers.enum, true, enumOne).result)
  })
})

test.group('Remapper | enum | many', () => {
  test('pass an array of known members through', ({ assert }) => {
    assert.deepEqual(remap(displayRemappers.enum, ['admin', 'user'], enumMany).result, [
      'admin',
      'user',
    ])
  })

  test('accept an empty array', ({ assert }) => {
    assert.deepEqual(remap(displayRemappers.enum, [], enumMany).result, [])
  })

  test('defect when any member is unknown', ({ assert }) => {
    assert.isUndefined(remap(displayRemappers.enum, ['admin', 'nope'], enumMany).result)
  })

  test('defect when the value is not an array', ({ assert }) => {
    assert.include(remap(displayRemappers.enum, 'admin', enumMany).reason, 'array of enum')
  })
})

test.group('Remapper | ref | one', () => {
  test('trim a record to the keys the field declares', ({ assert }) => {
    const record = { id: 7, name: 'Acme', margin: 41 }
    assert.deepEqual(remap(displayRemappers.ref, record, refOne).result, { name: 'Acme' })
  })

  test('widen the trim to the keys a link target reads', ({ assert }) => {
    const record = { id: 7, name: 'Acme', margin: 41 }
    assert.deepEqual(remap(displayRemappers.ref, record, refLinked).result, {
      name: 'Acme',
      id: 7,
    })
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.ref, null, refOne).result)
    assert.isNull(remap(displayRemappers.ref, undefined, refOne).result)
  })

  test('defect when a needed key is missing', ({ assert }) => {
    assert.include(remap(displayRemappers.ref, { id: 7 }, refOne).reason, 'missing')
    assert.include(remap(displayRemappers.ref, { name: 'Acme' }, refLinked).reason, 'missing')
  })

  test('accept a scalar as display text, unless a link needs the record', ({ assert }) => {
    assert.equal(remap(displayRemappers.ref, 'Acme', refOne).result, 'Acme')
    assert.equal(remap(displayRemappers.ref, 7, refOne).result, '7')
    assert.include(
      remap(displayRemappers.ref, 'Acme', refLinked).reason,
      'needs the related record'
    )
  })

  test('defect on an array where one record was expected', ({ assert }) => {
    assert.isUndefined(remap(displayRemappers.ref, [], refOne).result)
  })
})

test.group('Remapper | ref | many', () => {
  test('trim each member to the keys the field declares', ({ assert }) => {
    const records = [{ id: 7, name: 'Acme', margin: 41 }]
    assert.deepEqual(remap(displayRemappers.ref, records, refMany).result, [{ name: 'Acme' }])
  })

  test('defect when the value is not an array', ({ assert }) => {
    assert.include(remap(displayRemappers.ref, {}, refMany).reason, 'array of related')
  })

  test('refuse the set when one member misses a key', ({ assert }) => {
    assert.isUndefined(remap(displayRemappers.ref, [{ id: 7 }], refMany).result)
  })
})

test.group('Remapper | has', () => {
  test('remap the collection of related records, trimmed', ({ assert }) => {
    const records = [{ id: 7, name: 'Acme', margin: 41 }]
    assert.deepEqual(remap(displayRemappers.has, records, hasMany).result, [{ name: 'Acme' }])
    assert.deepEqual(remap(displayRemappers.has, records, hasOne).result, [{ name: 'Acme' }])
    assert.isNull(remap(displayRemappers.has, null, hasOne).result)
  })

  test('defect when the value is not an array, or a member misses a key', ({ assert }) => {
    assert.include(remap(displayRemappers.has, {}, hasMany).reason, 'array of related')
    assert.isUndefined(remap(displayRemappers.has, [{ id: 7 }], hasMany).result)
  })
})
