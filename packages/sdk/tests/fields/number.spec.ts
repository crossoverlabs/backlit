/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import { InvalidArgumentsException } from '@poppinss/exception'
import type { NumberUnit } from '@usebacklit/protocol'

import { collectDefects } from '../helpers/defects.ts'
import type {} from '../helpers/rank_format.ts'
import { fields } from '../../src/main.ts'
import { NODE_FOR, VALUE_FOR } from '../../src/symbols.ts'

test.group('Field | number | node', () => {
  test('produce a node with each option of the field', ({ assert }) => {
    const node = fields
      .number('stock', {
        label: 'Stock',
        description: 'Units in the warehouse',
        decimals: 2,
        min: 0,
        max: 500,
        step: 5,
        allowOutOfRange: true,
      })
      [NODE_FOR]({ role: 'input' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'stock',
      label: 'Stock',
      description: 'Units in the warehouse',
      decimals: 2,
      min: 0,
      max: 500,
      step: 5,
      allowOutOfRange: true,
      role: 'input',
      variant: 'input',
    })
  })

  test('carry the {options.format} format and its options on the node in the {role} role')
    .with([
      { name: 'seats', options: { label: 'Seats', format: 'integer' }, role: 'summary' },
      { name: 'orderId', options: { label: 'Order', format: 'identifier' }, role: 'detail' },
      {
        name: 'discount',
        options: { label: 'Discount', format: 'percent', max: 1 },
        role: 'summary',
      },
      {
        name: 'price',
        options: { label: 'Price', format: 'currency', currency: 'USD', minorUnits: true },
        role: 'summary',
      },
      {
        name: 'weight',
        options: { label: 'Weight', format: 'unit', unit: 'kilogram' },
        role: 'detail',
      },
      {
        name: 'size',
        options: { label: 'Size', format: 'fileSize', binary: true, inputUnit: 'gigabyte' },
        role: 'input',
      },
      {
        name: 'callLength',
        options: {
          label: 'Call length',
          format: 'duration',
          storedUnit: 'millisecond',
          inputUnit: 'hour',
        },
        role: 'input',
      },
    ] as const)
    .run(({ assert }, { name, options, role }) => {
      const node = fields.number(name, options)[NODE_FOR]({ role })

      assert.containsSubset(node, { kind: 'number', name, ...options, role })
    })

  test('carry the prefix and the suffix on the node in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const node = fields
        .number('price', {
          format: 'currency',
          currency: 'USD',
          prefix: 'approx.',
          suffix: '/ month',
        })
        [NODE_FOR]({ role })

      assert.equal(node.prefix, 'approx.')
      assert.propertyVal(node, 'suffix', '/ month')
    })

  test('keep the format when configure gives other options', ({ assert }) => {
    const node = fields
      .number('seats', { format: 'integer' })
      .configure({ max: 50 })
      [NODE_FOR]({ role: 'input' })

    assert.equal(node.format, 'integer')
    assert.equal(node.max, 50)
  })

  test('keep only the label and the description when configure gives a new format', ({
    assert,
  }) => {
    const node = fields
      .number('size', {
        label: 'Size',
        description: 'The size of the upload',
        format: 'duration',
        inputUnit: 'hour',
        summaryVariant: 'bar',
        max: 10,
      })
      .configure({ format: 'fileSize' })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'size',
      label: 'Size',
      description: 'The size of the upload',
      format: 'fileSize',
      role: 'summary',
      variant: 'plain',
    })
  })

  test('drop the options of the old format when configure gives a plain number', ({ assert }) => {
    const node = fields
      .number('callLength', {
        label: 'Call length',
        format: 'duration',
        inputUnit: 'hour',
        summaryVariant: 'bar',
        max: 10,
      })
      .configure({ format: undefined })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'callLength',
      label: 'Call length',
      role: 'summary',
      variant: 'plain',
    })
  })

  test('put the options of configure over the label when it gives a new format', ({ assert }) => {
    const node = fields
      .number('size', { label: 'Call length', format: 'duration', inputUnit: 'hour' })
      .configure({ format: 'fileSize', label: 'Size', inputUnit: 'gigabyte' })
      [NODE_FOR]({ role: 'input' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'size',
      label: 'Size',
      format: 'fileSize',
      inputUnit: 'gigabyte',
      role: 'input',
      variant: 'input',
    })
  })

  test('use the default variant {variant} of the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      assert.deepEqual(fields.number('stock')[NODE_FOR]({ role }), {
        kind: 'number',
        name: 'stock',
        label: '',
        role,
        variant,
      })
    })

  test('send each option of a format that an app adds on the node in the {role} role')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const node = fields
        .number('rank', { label: 'Rank', format: 'rank', ordinal: true, max: 10 })
        [NODE_FOR]({ role })

      assert.deepEqual(node, {
        kind: 'number',
        name: 'rank',
        label: 'Rank',
        format: 'rank',
        ordinal: true,
        max: 10,
        role,
        variant,
      })
    })

  test('send the variant options of a format that an app adds on the node', ({ assert }) => {
    const node = fields
      .number('rank', { format: 'rank', summaryVariant: 'compact', detailVariant: 'plain' })
      [NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'rank',
      label: '',
      format: 'rank',
      summaryVariant: 'compact',
      detailVariant: 'plain',
      role: 'summary',
      variant: 'compact',
    })
  })

  test('send only the options of a plain number for the {format} format')
    .with(['integer', 'identifier', 'percent'] as const)
    .run(({ assert }, format) => {
      const node = fields
        .number('n', { label: 'N', format, min: 0, detailVariant: 'plain' })
        [NODE_FOR]({ role: 'summary' })

      assert.deepEqual(node, {
        kind: 'number',
        name: 'n',
        label: 'N',
        format,
        min: 0,
        role: 'summary',
        variant: 'plain',
      })
    })
})

test.group('Field | number | value', () => {
  test('normalize the {label} to {expected} in the {role} role')
    .with([
      { label: 'integer', raw: 42, expected: 42, role: 'summary' },
      { label: 'negative float', raw: -3.5, expected: -3.5, role: 'detail' },
      { label: 'zero', raw: 0, expected: 0, role: 'input' },
      { label: 'safe bigint', raw: 9007199254740991n, expected: 9007199254740991, role: 'summary' },
      { label: 'string of a number', raw: '12.75', expected: 12.75, role: 'detail' },
      { label: 'string of a number', raw: ' 8 ', expected: 8, role: 'input' },
      { label: 'null', raw: null, expected: null, role: 'summary' },
      { label: 'null', raw: null, expected: null, role: 'input' },
      { label: 'undefined', raw: undefined, expected: null, role: 'input' },
    ] as const)
    .run(({ assert }, { raw, expected, role }) => {
      const field = fields.number('stock')
      const { report, reasons } = collectDefects()

      assert.strictEqual(
        field[VALUE_FOR]({ stock: raw }, field[NODE_FOR]({ role }), report),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('report a value that is not a number: {reason}')
    .with([
      { raw: 9007199254740993n, reason: 'expected a number, got 9007199254740993' },
      { raw: 'many', reason: 'expected a number, got "many"' },
      { raw: '', reason: 'expected a number, got ""' },
      { raw: true, reason: 'expected a number, got true' },
      { raw: { amount: 1 }, reason: 'expected a number, got {"amount":1}' },
      { raw: [1], reason: 'expected a number, got [1]' },
      { raw: Number.NaN, reason: 'expected a number, got NaN' },
      { raw: Number.POSITIVE_INFINITY, reason: 'expected a number, got Infinity' },
    ])
    .run(({ assert }, { raw, reason }) => {
      const field = fields.number('stock')
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ stock: raw }, node, report))
      assert.deepEqual(reasons, [reason])
    })

  test('report the string of digits {raw} of the {format} format in the {role} role')
    .with([
      {
        raw: '000123',
        format: 'identifier',
        role: 'summary',
        reason:
          'cannot hold "000123" exactly as a number, because the number is 123. ' +
          'Use fields.text for this value',
      },
      {
        raw: '000123',
        format: undefined,
        role: 'input',
        reason:
          'cannot hold "000123" exactly as a number, because the number is 123. ' +
          'Use fields.text for this value',
      },
      {
        raw: '000123',
        format: 'percent',
        role: 'detail',
        reason:
          'cannot hold "000123" exactly as a number, because the number is 123. ' +
          'Use fields.text for this value',
      },
      {
        raw: '1234567890123456789',
        format: 'identifier',
        role: 'detail',
        reason:
          'cannot hold "1234567890123456789" exactly as a number, because its size is ' +
          'above 9007199254740991. Use fields.text for this value',
      },
      {
        raw: '1234567890123456789',
        format: 'integer',
        role: 'summary',
        reason:
          'cannot hold "1234567890123456789" exactly as a number, because its size is ' +
          'above 9007199254740991. Use fields.text for this value',
      },
      {
        raw: '9007199254740992',
        format: 'identifier',
        role: 'input',
        reason:
          'cannot hold "9007199254740992" exactly as a number, because its size is ' +
          'above 9007199254740991. Use fields.text for this value',
      },
    ] as const)
    .run(({ assert }, { raw, format, role, reason }) => {
      const field = fields.number('orderId', { format })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ orderId: raw }, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, [reason])
    })

  test('read the string {raw} of an identifier as {expected}')
    .with([
      { raw: '104213', expected: 104213 },
      { raw: '1.50', expected: 1.5 },
      { raw: '0', expected: 0 },
      { raw: '9007199254740991', expected: 9007199254740991 },
    ])
    .run(({ assert }, { raw, expected }) => {
      const field = fields.number('orderId', { format: 'identifier' })
      const { report, reasons } = collectDefects()

      assert.strictEqual(
        field[VALUE_FOR]({ orderId: raw }, field[NODE_FOR]({ role: 'summary' }), report),
        expected
      )
      assert.deepEqual(reasons, [])
    })

  test('report a missing key as a defect in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields.number('stock')
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({}, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, ['the field is missing from the record'])
    })

  test('normalize a missing key to null in the input role', ({ assert }) => {
    const field = fields.number('stock')
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, field[NODE_FOR]({ role: 'input' }), report))
    assert.deepEqual(reasons, [])
  })
})

test.group('Field | number | configure callbacks', () => {
  test('wrap the value with the options of the record in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price')
        .configure((row: { price: number; precise: boolean }) => ({
          decimals: row.precise ? 3 : 1,
          max: 100,
        }))
      const node = field[NODE_FOR]({ role })
      const { report } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ price: 12.5, precise: true }, node, report), {
        value: 12.5,
        decimals: 3,
        max: 100,
      })
    })

  test('send the suffix of the record with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('reps', { suffix: 'sets' })
        .configure((row: { reps: number }) => ({ suffix: row.reps === 1 ? 'set' : 'sets' }))
      const node = field[NODE_FOR]({ role })
      const { report } = collectDefects()

      assert.propertyVal(node, 'suffix', 'sets')
      assert.deepEqual(field[VALUE_FOR]({ reps: 1 }, node, report), { value: 1, suffix: 'set' })
    })

  test('keep the plain number when a callback returns no option', ({ assert }) => {
    const field = fields.number('price').configure(() => ({ decimals: undefined }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 12.5 }, node, report), 12.5)
  })

  test('keep null when the value is null even if a callback returns an option', ({ assert }) => {
    const field = fields.number('price').configure(() => ({ decimals: 2 }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.isNull(field[VALUE_FOR]({ price: null }, node, report))
  })

  test('merge the callbacks in order so a later callback wins', ({ assert }) => {
    const field = fields
      .number('price')
      .configure(() => ({ decimals: 1, min: 0 }))
      .configure(() => ({ decimals: 2 }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ price: 4 }, node, report), {
      value: 4,
      decimals: 2,
      min: 0,
    })
  })

  test('keep the options of the field on the node, not on the value', ({ assert }) => {
    const field = fields.number('price', { decimals: 2 })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.propertyVal(node, 'decimals', 2)
    assert.strictEqual(field[VALUE_FOR]({ price: 4 }, node, report), 4)
  })
})

test.group('Field | number | currency', () => {
  test('send a plain number when the currency is on the field', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 1200 }, node, report), 1200)
    assert.deepEqual(reasons, [])
  })

  test('send the currency of the record with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price', { format: 'currency' })
        .configure((row: { price: number; currency: string }) => ({ currency: row.currency }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ price: 940, currency: 'EUR' }, node, report), {
        value: 940,
        currency: 'EUR',
      })
      assert.deepEqual(reasons, [])
    })

  test('prefer the currency of the record over the currency of the field', ({ assert }) => {
    const field = fields
      .number('price', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'JPY' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ price: 15800 }, node, report), {
      value: 15800,
      currency: 'JPY',
    })
  })

  test('send null and report a defect for money with no currency in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price', { format: 'currency' })
        .configure((row: { price: number; currency?: string }) => ({ currency: row.currency }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
      assert.deepEqual(reasons, ['money has no currency'])
    })

  test('send null and report a defect for the currency code {currency}')
    .with([{ currency: 'US' }, { currency: 'USDX' }, { currency: 'U$D' }, { currency: '' }])
    .run(({ assert }, { currency }) => {
      const field = fields.number('price', { format: 'currency', currency })
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
      assert.deepEqual(reasons, [
        `expected a currency code of three letters, got ${JSON.stringify(currency)}`,
      ])
    })

  test('send null and report a defect for a code of the record that is not three letters', ({
    assert,
  }) => {
    const field = fields
      .number('price', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'US' }))
    const node = field[NODE_FOR]({ role: 'detail' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
    assert.deepEqual(reasons, ['expected a currency code of three letters, got "US"'])
  })

  test('pass a code of three letters that Intl does not know', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USX' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 1 }, node, report), 1)
    assert.deepEqual(reasons, [])
  })

  test('send null with no defect when money with no currency has no value', ({ assert }) => {
    const field = fields.number('price', { format: 'currency' })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, node, report))
    assert.deepEqual(reasons, [])
  })

  test('send the value in the stored unit with minorUnits', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD', minorUnits: true })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 120050 }, node, report), 120050)
  })
})

test.group('Field | number | unit', () => {
  test('send a plain number when the unit is on the field', ({ assert }) => {
    const field = fields.number('weight', { format: 'unit', unit: 'kilogram' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ weight: 2.4 }, node, report), 2.4)
    assert.deepEqual(reasons, [])
  })

  test('send the unit of the record with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('speed', { format: 'unit' })
        .configure((row: { speed: number; metric: boolean }) => ({
          unit: row.metric ? 'kilometer-per-hour' : 'mile-per-hour',
        }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ speed: 88, metric: true }, node, report), {
        value: 88,
        unit: 'kilometer-per-hour',
      })
      assert.deepEqual(reasons, [])
    })

  test('prefer the unit of the record over the unit of the field', ({ assert }) => {
    const field = fields
      .number('weight', { format: 'unit', unit: 'kilogram' })
      .configure(() => ({ unit: 'pound' as const }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ weight: 5 }, node, report), { value: 5, unit: 'pound' })
  })

  test('pass the unit {unit}')
    .with([
      { unit: 'kilometer-per-hour' },
      { unit: 'fluid-ounce-per-gallon' },
      { unit: 'mile-scandinavian' },
      { unit: 'percent' },
    ] as const)
    .run(({ assert }, { unit }) => {
      const field = fields.number('measure', { format: 'unit', unit })
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.strictEqual(field[VALUE_FOR]({ measure: 88 }, node, report), 88)
      assert.deepEqual(reasons, [])
    })

  test('send null and report a defect for the unit {unit}')
    .with([
      { unit: 'kgs' },
      { unit: 'kilometer-per-hour-per-second' },
      { unit: 'per-hour' },
      { unit: 'kilometer-per-' },
      { unit: '' },
    ])
    .run(({ assert }, { unit }) => {
      /**
       * An app in JavaScript, or a value cast in TypeScript, can give any name.
       */
      const field = fields.number('measure', { format: 'unit', unit: unit as NumberUnit })
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ measure: 2.4 }, node, report))
      assert.deepEqual(reasons, [
        `expected a unit of Intl.NumberFormat, got ${JSON.stringify(unit)}`,
      ])
    })

  test('send null and report a defect for a measurement with no unit in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields.number('weight', { format: 'unit' })
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ weight: 2.4 }, node, report))
      assert.deepEqual(reasons, ['a measurement has no unit'])
    })

  test('send null with no defect when a measurement with no unit has no value', ({ assert }) => {
    const field = fields.number('weight', { format: 'unit' })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, node, report))
    assert.deepEqual(reasons, [])
  })
})

test.group('Field | number | fileSize', () => {
  test('send the options of the record with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('size', { format: 'fileSize' })
        .configure((row: { size: number; isBinary: boolean }) => ({
          binary: row.isBinary,
          inputUnit: 'kilobyte',
        }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ size: 2450000, isBinary: true }, node, report), {
        value: 2450000,
        binary: true,
        inputUnit: 'kilobyte',
      })
      assert.deepEqual(reasons, [])
    })
})

test.group('Field | number | duration', () => {
  test('send the options of the record with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('callLength', { format: 'duration' })
        .configure((row: { callLength: number; isPrecise: boolean }) => ({
          storedUnit: row.isPrecise ? 'millisecond' : 'second',
          inputUnit: 'second',
        }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ callLength: 1500, isPrecise: true }, node, report), {
        value: 1500,
        storedUnit: 'millisecond',
        inputUnit: 'second',
      })
      assert.deepEqual(reasons, [])
    })
})

test.group('Field | number | tone', () => {
  test('keep a fixed tone on the node in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const node = fields.number('stock', { tone: 'warning' })[NODE_FOR]({ role })

      assert.propertyVal(node, 'tone', 'warning')
    })

  test('keep a fixed tone on the node in the {variant} variant')
    .with(['bar', 'compact'] as const)
    .run(({ assert }, variant) => {
      const node = fields
        .number('stock', { tone: 'warning', max: 500, summaryVariant: variant })
        [NODE_FOR]({ role: 'summary' })

      assert.propertyVal(node, 'tone', 'warning')
    })

  test('omit a fixed tone on the node in the input role', ({ assert }) => {
    const node = fields.number('stock', { tone: 'warning' })[NODE_FOR]({ role: 'input' })

    assert.notProperty(node, 'tone')
  })

  test('send the tone of the record with the value in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('stock')
        .configure((row: { stock: number }) => ({ tone: row.stock < 10 ? 'warning' : 'neutral' }))
      const node = field[NODE_FOR]({ role })
      const { report } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ stock: 8 }, node, report), {
        value: 8,
        tone: 'warning',
      })
    })

  test('send a plain number when the record gives only a tone in the input role', ({ assert }) => {
    let calls = 0
    const field = fields.number('stock').configure(() => {
      calls++
      return { tone: 'warning' }
    })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ stock: 8 }, node, report), 8)
    assert.equal(calls, 1)
  })

  test('keep the other options of the record and leave out its tone in the input role', ({
    assert,
  }) => {
    const field = fields.number('stock').configure(() => ({ tone: 'warning', max: 500 }))
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ stock: 8 }, node, report), { value: 8, max: 500 })
  })

  test('send the tone of the record with money in the summary role', ({ assert }) => {
    const field = fields
      .number('balance', { format: 'currency', currency: 'USD' })
      .configure((row: { balance: number }) => ({ tone: row.balance < 0 ? 'danger' : 'success' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ balance: -1250.75 }, node, report), {
      value: -1250.75,
      tone: 'danger',
    })
  })
})

test.group('Field | number | clone', () => {
  test('copy the full configuration and callbacks', ({ assert }) => {
    const source = fields
      .number('price', { label: 'Price', decimals: 2 })
      .configure(() => ({ max: 10 }))
    const copy = source.clone()
    const node = copy[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.deepEqual(node, source[NODE_FOR]({ role: 'summary' }))
    assert.deepEqual(copy[VALUE_FOR]({ price: 4 }, node, report), { value: 4, max: 10 })
  })

  test('detach the configured copy from the source', ({ assert }) => {
    const source = fields.number('price', { decimals: 1 })
    const copy = source.configure({ decimals: 3 }).configure(() => ({ max: 9 }))
    const sourceNode = source[NODE_FOR]({ role: 'summary' })
    const copyNode = copy[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.propertyVal(sourceNode, 'decimals', 1)
    assert.propertyVal(copyNode, 'decimals', 3)
    assert.strictEqual(source[VALUE_FOR]({ price: 4 }, sourceNode, report), 4)
    assert.deepEqual(copy[VALUE_FOR]({ price: 4 }, copyNode, report), { value: 4, max: 9 })
  })
})

test.group('Field | number | bar', () => {
  test('give a percentage in the bar variant a max of 1 in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const node = fields
        .number('done', { format: 'percent', summaryVariant: 'bar', detailVariant: 'bar' })
        [NODE_FOR]({ role })

      assert.deepEqual(node, {
        kind: 'number',
        name: 'done',
        label: '',
        format: 'percent',
        max: 1,
        role,
        variant: 'bar',
      })
    })

  test('keep the max of a percentage in the bar variant', ({ assert }) => {
    const node = fields
      .number('done', { format: 'percent', summaryVariant: 'bar', max: 0.5 })
      [NODE_FOR]({ role: 'summary' })

    assert.equal(node.max, 0.5)
  })

  test('give no max to a percentage in another variant', ({ assert }) => {
    const node = fields
      .number('done', { format: 'percent', summaryVariant: 'bar' })
      [NODE_FOR]({ role: 'detail' })

    assert.notProperty(node, 'max')
  })

  test('throw when a bar has no max from the field nor from the record', ({ assert }) => {
    const field = fields.number('sent', { summaryVariant: 'bar' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.throws(
      () => field[VALUE_FOR]({ sent: 42 }, node, report),
      InvalidArgumentsException,
      'The number field "sent" shows a bar, but it has no max. Set max on the field, or return ' +
        'it from a configure callback.'
    )
  })

  test('send the max of the record when only a configure callback gives max', ({ assert }) => {
    const field = fields
      .number('sent', { detailVariant: 'bar' })
      .configure((row: { sent: number; recipients: number }) => ({ max: row.recipients }))
    const node = field[NODE_FOR]({ role: 'detail' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ sent: 42, recipients: 100 }, node, report), {
      value: 42,
      max: 100,
    })
  })

  test('send a plain number when the field gives max', ({ assert }) => {
    const field = fields.number('sent', { summaryVariant: 'bar', max: 100 })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ sent: 42 }, node, report), 42)
  })
})

test.group('Field | number | slider', () => {
  test('give a percentage in the slider variant a min of 0 and a max of 1', ({ assert }) => {
    const node = fields
      .number('discount', { format: 'percent', inputVariant: 'slider' })
      [NODE_FOR]({ role: 'input' })

    assert.deepEqual(node, {
      kind: 'number',
      name: 'discount',
      label: '',
      format: 'percent',
      min: 0,
      max: 1,
      role: 'input',
      variant: 'slider',
    })
  })

  test('keep the min and the max of a percentage in the slider variant', ({ assert }) => {
    const node = fields
      .number('discount', { format: 'percent', inputVariant: 'slider', min: 0.1, max: 0.5 })
      [NODE_FOR]({ role: 'input' })

    assert.equal(node.min, 0.1)
    assert.equal(node.max, 0.5)
  })

  test('give no min and no max to a percentage in the input variant', ({ assert }) => {
    const node = fields.number('discount', { format: 'percent' })[NODE_FOR]({ role: 'input' })

    assert.notProperty(node, 'min')
    assert.notProperty(node, 'max')
  })

  test('throw when a slider has no max from the field nor from the record', ({ assert }) => {
    const field = fields.number('hours', { inputVariant: 'slider', min: 0 })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.throws(
      () => field[VALUE_FOR]({ hours: 12 }, node, report),
      InvalidArgumentsException,
      'The number field "hours" shows a slider, but it has no min or no max. Set min and max ' +
        'on the field, or return them from a configure callback.'
    )
  })

  test('throw when a slider has no min from the field nor from the record', ({ assert }) => {
    const field = fields.number('hours', { inputVariant: 'slider', max: 40 })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.throws(
      () => field[VALUE_FOR]({ hours: 12 }, node, report),
      InvalidArgumentsException,
      'The number field "hours" shows a slider, but it has no min or no max. Set min and max ' +
        'on the field, or return them from a configure callback.'
    )
  })

  test('send the range of the record when a configure callback gives min and max', ({ assert }) => {
    const field = fields
      .number('hours', { inputVariant: 'slider' })
      .configure((row: { hours: number; budget: number }) => ({ min: 0, max: row.budget }))
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.deepEqual(field[VALUE_FOR]({ hours: 12, budget: 40 }, node, report), {
      value: 12,
      min: 0,
      max: 40,
    })
  })

  test('send a plain number when the field gives min and max', ({ assert }) => {
    const field = fields.number('hours', { inputVariant: 'slider', min: 0, max: 40 })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ hours: 45 }, node, report), 45)
  })
})
