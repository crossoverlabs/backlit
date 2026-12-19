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
  test('include all configured field options on the node', ({ assert }) => {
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

  test('include the {options.format} format and its options on the {role} node')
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

  test('include the prefix and suffix on the {role} node')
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

  test('preserve the format when configure changes other options', ({ assert }) => {
    const node = fields
      .number('seats', { format: 'integer' })
      .configure({ max: 50 })
      [NODE_FOR]({ role: 'input' })

    assert.equal(node.format, 'integer')
    assert.equal(node.max, 50)
  })

  test('retain only the label and description when switching formats', ({ assert }) => {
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

  test('discard format-specific options when switching to a plain number', ({ assert }) => {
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

  test('override the label when switching formats', ({ assert }) => {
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

  test('default to the {variant} variant in the {role} role')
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

  test('include all custom format options on the {role} node')
    .with([
      { role: 'summary', variant: 'plain' },
      { role: 'detail', variant: 'plain' },
      { role: 'input', variant: 'input' },
    ] as const)
    .run(({ assert }, { role, variant }) => {
      const node = fields
        .number('rank', { label: 'Rank', format: 'rank', isOrdinal: true, max: 10 })
        [NODE_FOR]({ role })

      assert.deepEqual(node, {
        kind: 'number',
        name: 'rank',
        label: 'Rank',
        format: 'rank',
        isOrdinal: true,
        max: 10,
        role,
        variant,
      })
    })

  test('omit custom format variant options and input tone from the node', ({ assert }) => {
    const summaryNode = fields
      .number('rank', {
        format: 'rank',
        summaryVariant: 'compact',
        detailVariant: 'plain',
        tone: 'info',
      })
      [NODE_FOR]({ role: 'summary' })
    const inputNode = fields
      .number('rank', { format: 'rank', summaryVariant: 'compact', tone: 'info' })
      [NODE_FOR]({ role: 'input' })

    assert.deepEqual(summaryNode, {
      kind: 'number',
      name: 'rank',
      label: '',
      format: 'rank',
      tone: 'info',
      role: 'summary',
      variant: 'compact',
    })
    assert.deepEqual(inputNode, {
      kind: 'number',
      name: 'rank',
      label: '',
      format: 'rank',
      role: 'input',
      variant: 'input',
    })
  })

  test('drop previous record callbacks when switching formats', ({ assert }) => {
    const field = fields
      .number('amount', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'EUR' }))
      .configure({ format: 'integer' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.equal(field[VALUE_FOR]({ amount: 42 }, node, report), 42)
    assert.deepEqual(reasons, [])
  })

  test('include only plain number options for the {format} format')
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

  test('report a nonnumeric value with the reason "{reason}"')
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

  test(
    'report a defect when converting "{raw}" to a number would lose information for {format} in the {role} role'
  )
    .with([
      {
        raw: '000123',
        format: 'identifier',
        role: 'summary',
        reason:
          'converting "000123" to a number changes it to 123. ' + 'Use fields.text for this value',
      },
      {
        raw: '000123',
        format: undefined,
        role: 'input',
        reason:
          'converting "000123" to a number changes it to 123. ' + 'Use fields.text for this value',
      },
      {
        raw: '000123',
        format: 'percent',
        role: 'detail',
        reason:
          'converting "000123" to a number changes it to 123. ' + 'Use fields.text for this value',
      },
      {
        raw: '1234567890123456789',
        format: 'identifier',
        role: 'detail',
        reason:
          '"1234567890123456789" is outside the safe integer range ' +
          '(±9007199254740991). Use fields.text for this value',
      },
      {
        raw: '1234567890123456789',
        format: 'integer',
        role: 'summary',
        reason:
          '"1234567890123456789" is outside the safe integer range ' +
          '(±9007199254740991). Use fields.text for this value',
      },
      {
        raw: '9007199254740992',
        format: 'identifier',
        role: 'input',
        reason:
          '"9007199254740992" is outside the safe integer range ' +
          '(±9007199254740991). Use fields.text for this value',
      },
    ] as const)
    .run(({ assert }, { raw, format, role, reason }) => {
      const field = fields.number('orderId', { format })
      const { report, reasons } = collectDefects()

      assert.isUndefined(field[VALUE_FOR]({ orderId: raw }, field[NODE_FOR]({ role }), report))
      assert.deepEqual(reasons, [reason])
    })

  test('normalize the identifier string "{raw}" to {expected}')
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
  test('include per-record options with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price')
        .configure((row: { price: number; usingThreeDecimalPlaces: boolean }) => ({
          decimals: row.usingThreeDecimalPlaces ? 3 : 1,
          max: 100,
        }))
      const node = field[NODE_FOR]({ role })

      assert.deepEqual(
        field[VALUE_FOR]({ price: 12.5, usingThreeDecimalPlaces: true }, node, () => undefined),
        {
          value: 12.5,
          decimals: 3,
          max: 100,
        }
      )
    })

  test('include the record’s suffix with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('setCount', { suffix: 'sets' })
        .configure((row: { setCount: number }) => ({ suffix: row.setCount === 1 ? 'set' : 'sets' }))
      const node = field[NODE_FOR]({ role })

      assert.propertyVal(node, 'suffix', 'sets')
      assert.deepEqual(
        field[VALUE_FOR]({ setCount: 1 }, node, () => undefined),
        { value: 1, suffix: 'set' }
      )
    })

  test('return the number directly when a callback supplies no options', ({ assert }) => {
    const field = fields.number('price').configure(() => ({ decimals: undefined }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.strictEqual(
      field[VALUE_FOR]({ price: 12.5 }, node, () => undefined),
      12.5
    )
  })

  test('preserve null even when a callback supplies options', ({ assert }) => {
    const field = fields.number('price').configure(() => ({ decimals: 2 }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.isNull(field[VALUE_FOR]({ price: null }, node, () => undefined))
  })

  test('let later callbacks override earlier options', ({ assert }) => {
    const field = fields
      .number('price')
      .configure(() => ({ decimals: 1, min: 0 }))
      .configure(() => ({ decimals: 2 }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(
      field[VALUE_FOR]({ price: 4 }, node, () => undefined),
      {
        value: 4,
        decimals: 2,
        min: 0,
      }
    )
  })

  test('keep field-level options on the node', ({ assert }) => {
    const field = fields.number('price', { decimals: 2 })
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.propertyVal(node, 'decimals', 2)
    assert.strictEqual(
      field[VALUE_FOR]({ price: 4 }, node, () => undefined),
      4
    )
  })
})

test.group('Field | number | currency', () => {
  test('return the number directly when the field specifies the currency', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 1200 }, node, report), 1200)
    assert.deepEqual(reasons, [])
  })

  test('include the record’s currency with the amount in the {role} role')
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

  test('let the record override the field’s currency', ({ assert }) => {
    const field = fields
      .number('price', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'JPY' }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(
      field[VALUE_FOR]({ price: 15800 }, node, () => undefined),
      {
        value: 15800,
        currency: 'JPY',
      }
    )
  })

  test('return null and report a missing currency in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('price', { format: 'currency' })
        .configure((row: { price: number; currency?: string }) => ({ currency: row.currency }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
      assert.deepEqual(reasons, ['missing currency code'])
    })

  test('return null and report the invalid currency code {currency}')
    .with([{ currency: 'US' }, { currency: 'USDX' }, { currency: 'U$D' }, { currency: '' }])
    .run(({ assert }, { currency }) => {
      const field = fields.number('price', { format: 'currency', currency })
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
      assert.deepEqual(reasons, [
        `expected a three-letter currency code, got ${JSON.stringify(currency)}`,
      ])
    })

  test('return null and report a record’s currency code unless it has three letters', ({
    assert,
  }) => {
    const field = fields
      .number('price', { format: 'currency', currency: 'USD' })
      .configure(() => ({ currency: 'US' }))
    const node = field[NODE_FOR]({ role: 'detail' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({ price: 1200 }, node, report))
    assert.deepEqual(reasons, ['expected a three-letter currency code, got "US"'])
  })

  test('accept a three-letter currency code unknown to Intl', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USX' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ price: 1 }, node, report), 1)
    assert.deepEqual(reasons, [])
  })

  test('return null without reporting a missing currency for an empty amount', ({ assert }) => {
    const field = fields.number('price', { format: 'currency' })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, node, report))
    assert.deepEqual(reasons, [])
  })

  test('preserve the stored amount when minorUnits is enabled', ({ assert }) => {
    const field = fields.number('price', { format: 'currency', currency: 'USD', minorUnits: true })
    const node = field[NODE_FOR]({ role: 'input' })

    assert.strictEqual(
      field[VALUE_FOR]({ price: 120050 }, node, () => undefined),
      120050
    )
  })
})

test.group('Field | number | unit', () => {
  test('return the number directly when the field specifies the unit', ({ assert }) => {
    const field = fields.number('weight', { format: 'unit', unit: 'kilogram' })
    const node = field[NODE_FOR]({ role: 'summary' })
    const { report, reasons } = collectDefects()

    assert.strictEqual(field[VALUE_FOR]({ weight: 2.4 }, node, report), 2.4)
    assert.deepEqual(reasons, [])
  })

  test('include the record’s unit with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('speed', { format: 'unit' })
        .configure((row: { speed: number; usingMetricUnits: boolean }) => ({
          unit: row.usingMetricUnits ? 'kilometer-per-hour' : 'mile-per-hour',
        }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(field[VALUE_FOR]({ speed: 88, usingMetricUnits: true }, node, report), {
        value: 88,
        unit: 'kilometer-per-hour',
      })
      assert.deepEqual(reasons, [])
    })

  test('let the record override the field’s unit', ({ assert }) => {
    const field = fields
      .number('weight', { format: 'unit', unit: 'kilogram' })
      .configure(() => ({ unit: 'pound' as const }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(
      field[VALUE_FOR]({ weight: 5 }, node, () => undefined),
      { value: 5, unit: 'pound' }
    )
  })

  test('accept the unit {unit}')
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

  test('return null and report the unsupported unit {unit}')
    .with([
      { unit: 'kgs' },
      { unit: 'kilometer-per-hour-per-second' },
      { unit: 'per-hour' },
      { unit: 'kilometer-per-' },
      { unit: '' },
    ])
    .run(({ assert }, { unit }) => {
      /**
       * JavaScript callers can pass an unsupported unit name.
       */
      const field = fields.number('measure', { format: 'unit', unit: unit as NumberUnit })
      const node = field[NODE_FOR]({ role: 'summary' })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ measure: 2.4 }, node, report))
      assert.deepEqual(reasons, [
        `expected a unit supported by Intl.NumberFormat, got ${JSON.stringify(unit)}`,
      ])
    })

  test('return null and report a missing unit in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields.number('weight', { format: 'unit' })
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.isNull(field[VALUE_FOR]({ weight: 2.4 }, node, report))
      assert.deepEqual(reasons, ['missing measurement unit'])
    })

  test('return null without reporting a missing unit for an empty measurement', ({ assert }) => {
    const field = fields.number('weight', { format: 'unit' })
    const node = field[NODE_FOR]({ role: 'input' })
    const { report, reasons } = collectDefects()

    assert.isNull(field[VALUE_FOR]({}, node, report))
    assert.deepEqual(reasons, [])
  })
})

test.group('Field | number | fileSize', () => {
  test('include per-record options with the value in the {role} role')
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
  test('include per-record options with the value in the {role} role')
    .with(['summary', 'detail', 'input'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('callLength', { format: 'duration' })
        .configure((row: { callLength: number; isStoredInMilliseconds: boolean }) => ({
          storedUnit: row.isStoredInMilliseconds ? 'millisecond' : 'second',
          inputUnit: 'second',
        }))
      const node = field[NODE_FOR]({ role })
      const { report, reasons } = collectDefects()

      assert.deepEqual(
        field[VALUE_FOR]({ callLength: 1500, isStoredInMilliseconds: true }, node, report),
        {
          value: 1500,
          storedUnit: 'millisecond',
          inputUnit: 'second',
        }
      )
      assert.deepEqual(reasons, [])
    })
})

test.group('Field | number | tone', () => {
  test('keep the configured tone on the {role} node')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const node = fields.number('stock', { tone: 'warning' })[NODE_FOR]({ role })

      assert.propertyVal(node, 'tone', 'warning')
    })

  test('keep the configured tone on the {variant} node')
    .with(['bar', 'compact'] as const)
    .run(({ assert }, variant) => {
      const node = fields
        .number('stock', { tone: 'warning', max: 500, summaryVariant: variant })
        [NODE_FOR]({ role: 'summary' })

      assert.propertyVal(node, 'tone', 'warning')
    })

  test('omit the configured tone from input nodes', ({ assert }) => {
    const node = fields.number('stock', { tone: 'warning' })[NODE_FOR]({ role: 'input' })

    assert.notProperty(node, 'tone')
  })

  test('include the record’s tone with the value in the {role} role')
    .with(['summary', 'detail'] as const)
    .run(({ assert }, role) => {
      const field = fields
        .number('stock')
        .configure((row: { stock: number }) => ({ tone: row.stock < 10 ? 'warning' : 'neutral' }))
      const node = field[NODE_FOR]({ role })

      assert.deepEqual(
        field[VALUE_FOR]({ stock: 8 }, node, () => undefined),
        {
          value: 8,
          tone: 'warning',
        }
      )
    })

  test('return the number directly when tone is the only override for an input', ({ assert }) => {
    let configureCallbackCount = 0
    const field = fields.number('stock').configure(() => {
      configureCallbackCount++
      return { tone: 'warning' }
    })
    const node = field[NODE_FOR]({ role: 'input' })

    assert.strictEqual(
      field[VALUE_FOR]({ stock: 8 }, node, () => undefined),
      8
    )
    assert.equal(configureCallbackCount, 1)
  })

  test('omit the record’s tone from inputs while preserving other overrides', ({ assert }) => {
    const field = fields.number('stock').configure(() => ({ tone: 'warning', max: 500 }))
    const node = field[NODE_FOR]({ role: 'input' })

    assert.deepEqual(
      field[VALUE_FOR]({ stock: 8 }, node, () => undefined),
      { value: 8, max: 500 }
    )
  })

  test('include the record’s tone with the currency amount in the summary role', ({ assert }) => {
    const field = fields
      .number('balance', { format: 'currency', currency: 'USD' })
      .configure((row: { balance: number }) => ({ tone: row.balance < 0 ? 'danger' : 'success' }))
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(
      field[VALUE_FOR]({ balance: -1250.75 }, node, () => undefined),
      {
        value: -1250.75,
        tone: 'danger',
      }
    )
  })
})

test.group('Field | number | clone', () => {
  test('copy the full configuration and callbacks', ({ assert }) => {
    const source = fields
      .number('price', { label: 'Price', decimals: 2 })
      .configure(() => ({ max: 10 }))
    const copy = source.clone()
    const node = copy[NODE_FOR]({ role: 'summary' })

    assert.deepEqual(node, source[NODE_FOR]({ role: 'summary' }))
    assert.deepEqual(
      copy[VALUE_FOR]({ price: 4 }, node, () => undefined),
      { value: 4, max: 10 }
    )
  })

  test('keep the original field unchanged when configuring a copy', ({ assert }) => {
    const source = fields.number('price', { decimals: 1 })
    const copy = source.configure({ decimals: 3 }).configure(() => ({ max: 9 }))
    const sourceNode = source[NODE_FOR]({ role: 'summary' })
    const copyNode = copy[NODE_FOR]({ role: 'summary' })

    assert.propertyVal(sourceNode, 'decimals', 1)
    assert.propertyVal(copyNode, 'decimals', 3)
    assert.strictEqual(
      source[VALUE_FOR]({ price: 4 }, sourceNode, () => undefined),
      4
    )
    assert.deepEqual(
      copy[VALUE_FOR]({ price: 4 }, copyNode, () => undefined),
      { value: 4, max: 9 }
    )
  })
})

test.group('Field | number | bar', () => {
  test('default the maximum to 1 for percentage bars in the {role} role')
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

  test('preserve an explicit maximum for percentage bars', ({ assert }) => {
    const node = fields
      .number('done', { format: 'percent', summaryVariant: 'bar', max: 0.5 })
      [NODE_FOR]({ role: 'summary' })

    assert.equal(node.max, 0.5)
  })

  test('omit the default bar maximum when rendering the plain detail variant', ({ assert }) => {
    const node = fields
      .number('done', { format: 'percent', summaryVariant: 'bar' })
      [NODE_FOR]({ role: 'detail' })

    assert.notProperty(node, 'max')
  })

  test('reject a bar when neither the field nor the record supplies a maximum', ({ assert }) => {
    const field = fields.number('sent', { summaryVariant: 'bar' })
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.throws(
      () => field[VALUE_FOR]({ sent: 42 }, node, () => undefined),
      InvalidArgumentsException,
      'The bar for "sent" requires max. Set it on the field or return ' +
        'it from a configure callback.'
    )
  })

  test('include the maximum supplied by a configure callback', ({ assert }) => {
    const field = fields
      .number('sent', { detailVariant: 'bar' })
      .configure((row: { sent: number; recipients: number }) => ({ max: row.recipients }))
    const node = field[NODE_FOR]({ role: 'detail' })

    assert.deepEqual(
      field[VALUE_FOR]({ sent: 42, recipients: 100 }, node, () => undefined),
      {
        value: 42,
        max: 100,
      }
    )
  })

  test('return the number directly when the field specifies the maximum', ({ assert }) => {
    const field = fields.number('sent', { summaryVariant: 'bar', max: 100 })
    const node = field[NODE_FOR]({ role: 'summary' })

    assert.strictEqual(
      field[VALUE_FOR]({ sent: 42 }, node, () => undefined),
      42
    )
  })
})

test.group('Field | number | slider', () => {
  test('default percentage sliders to a range of 0 to 1', ({ assert }) => {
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

  test('preserve explicit limits on a percentage slider', ({ assert }) => {
    const node = fields
      .number('discount', { format: 'percent', inputVariant: 'slider', min: 0.1, max: 0.5 })
      [NODE_FOR]({ role: 'input' })

    assert.equal(node.min, 0.1)
    assert.equal(node.max, 0.5)
  })

  test('omit default limits for the percentage input variant', ({ assert }) => {
    const node = fields.number('discount', { format: 'percent' })[NODE_FOR]({ role: 'input' })

    assert.notProperty(node, 'min')
    assert.notProperty(node, 'max')
  })

  test('reject a slider when neither the field nor the record supplies a maximum', ({ assert }) => {
    const field = fields.number('hours', { inputVariant: 'slider', min: 0 })
    const node = field[NODE_FOR]({ role: 'input' })

    assert.throws(
      () => field[VALUE_FOR]({ hours: 12 }, node, () => undefined),
      InvalidArgumentsException,
      'The slider for "hours" requires min and max. Supply each limit ' +
        'on the field or in a configure callback.'
    )
  })

  test('reject a slider when neither the field nor the record supplies a minimum', ({ assert }) => {
    const field = fields.number('hours', { inputVariant: 'slider', max: 40 })
    const node = field[NODE_FOR]({ role: 'input' })

    assert.throws(
      () => field[VALUE_FOR]({ hours: 12 }, node, () => undefined),
      InvalidArgumentsException,
      'The slider for "hours" requires min and max. Supply each limit ' +
        'on the field or in a configure callback.'
    )
  })

  test('include both slider limits supplied by a configure callback', ({ assert }) => {
    const field = fields
      .number('hours', { inputVariant: 'slider' })
      .configure((row: { hours: number; budgetedHours: number }) => ({
        min: 0,
        max: row.budgetedHours,
      }))
    const node = field[NODE_FOR]({ role: 'input' })

    assert.deepEqual(
      field[VALUE_FOR]({ hours: 12, budgetedHours: 40 }, node, () => undefined),
      {
        value: 12,
        min: 0,
        max: 40,
      }
    )
  })

  test('return the number directly when the field specifies both slider limits', ({ assert }) => {
    const field = fields.number('hours', { inputVariant: 'slider', min: 0, max: 40 })
    const node = field[NODE_FOR]({ role: 'input' })

    assert.strictEqual(
      field[VALUE_FOR]({ hours: 45 }, node, () => undefined),
      45
    )
  })
})
