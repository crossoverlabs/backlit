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
import { remap, ROLE_OPTIONS, createDisplayRemapperMap } from './helpers.ts'

const displayRemappers = createDisplayRemapperMap()

const textNode = fields.text('t')[TO_NODE]()
const numberNode = fields.number('n')[TO_NODE]()
const booleanNode = fields.boolean('b')[TO_NODE]()
const dateNode = fields.date('d')[TO_NODE]()
const enumOne = fields.enum('e', ROLE_OPTIONS)[TO_NODE]()
const enumMany = fields.enum('e', ROLE_OPTIONS, { cardinality: 'many' })[TO_NODE]()
const enumNumeric = fields.enum('e', [{ value: '1', label: 'One' }])[TO_NODE]()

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

  // A date of an ORM or a date library is read for its shape, thus none of
  // them is a dependency ([[0198]]).
  test('read a date object through its own method', ({ assert }) => {
    const when = new Date('2026-07-17T00:00:00.000Z')

    assert.equal(
      remap(displayRemappers.date, { toJSDate: () => when }, dateNode).result,
      when.toISOString()
    )
    assert.equal(
      remap(displayRemappers.date, { toISOString: () => when.toISOString() }, dateNode).result,
      when.toISOString()
    )
    assert.equal(
      remap(displayRemappers.date, { toISO: () => when.toISOString() }, dateNode).result,
      when.toISOString()
    )
    assert.equal(
      remap(displayRemappers.date, { toJSON: () => when.toISOString() }, dateNode).result,
      when.toISOString()
    )
  })

  test('read the first method the date object carries', ({ assert }) => {
    const when = new Date('2026-07-17T00:00:00.000Z')
    const value = {
      toJSDate: () => when,
      toISO: () => '2000-01-01T00:00:00.000Z',
      toJSON: () => 'garbage',
    }

    assert.equal(remap(displayRemappers.date, value, dateNode).result, when.toISOString())
  })

  test('defect when the date method gives no date', ({ assert }) => {
    assert.include(
      remap(displayRemappers.date, { toJSDate: () => 42 }, dateNode).reason,
      'toJSDate() to give a date'
    )
    assert.include(
      remap(displayRemappers.date, { toISO: () => null }, dateNode).reason,
      'toISO() to give a date'
    )
    assert.include(
      remap(displayRemappers.date, { toJSON: () => 'garbage' }, dateNode).reason,
      'parseable'
    )
    assert.include(remap(displayRemappers.date, {}, dateNode).reason, 'object')
  })
})

test.group('Remapper | date | day', () => {
  const dayNode = fields.date('d', { precision: 'day' })[TO_NODE]()

  test('pass a YYYY-MM-DD string through unchanged', ({ assert }) => {
    assert.equal(remap(displayRemappers.date, '2026-07-17', dayNode).result, '2026-07-17')
  })

  test('take the UTC calendar day of a Date and an epoch number', ({ assert }) => {
    const when = new Date('2026-07-17T23:30:00.000Z')
    assert.equal(remap(displayRemappers.date, when, dayNode).result, '2026-07-17')
    assert.equal(remap(displayRemappers.date, when.getTime(), dayNode).result, '2026-07-17')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.date, null, dayNode).result)
    assert.isNull(remap(displayRemappers.date, undefined, dayNode).result)
  })

  test('defect on a datetime string and an invalid Date', ({ assert }) => {
    assert.include(
      remap(displayRemappers.date, '2026-07-17T00:00:00.000Z', dayNode).reason,
      'YYYY-MM-DD'
    )
    assert.include(remap(displayRemappers.date, new Date('nope'), dayNode).reason, 'invalid Date')
  })
})

test.group('Remapper | date | time', () => {
  const timeNode = fields.date('d', { precision: 'time' })[TO_NODE]()

  test('pass a HH:mm string through and drop seconds', ({ assert }) => {
    assert.equal(remap(displayRemappers.date, '09:30', timeNode).result, '09:30')
    assert.equal(remap(displayRemappers.date, '09:30:15', timeNode).result, '09:30')
    assert.equal(remap(displayRemappers.date, '09:30:15.250', timeNode).result, '09:30')
  })

  test('treat null and undefined as empty', ({ assert }) => {
    assert.isNull(remap(displayRemappers.date, null, timeNode).result)
    assert.isNull(remap(displayRemappers.date, undefined, timeNode).result)
  })

  test('defect on a Date, a number and a string that is not a time', ({ assert }) => {
    assert.include(remap(displayRemappers.date, new Date(), timeNode).reason, 'HH:mm')
    assert.include(remap(displayRemappers.date, 930, timeNode).reason, 'number')
    assert.include(remap(displayRemappers.date, '9:30', timeNode).reason, '9:30')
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
