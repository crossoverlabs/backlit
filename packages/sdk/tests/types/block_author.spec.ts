/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'
import type { Exception } from '@poppinss/exception'
import type { Field, FieldRole, GetFieldRoleAndVariantFor } from '@usebacklit/protocol'

import {
  E_MISSING_BAR_MAX,
  E_MISSING_FIELD_REMAPPER,
  E_MISSING_SLIDER_RANGE,
  E_UNKNOWN_FIELD_REMAPPER_ROLE,
  fields,
  FieldBuilder,
  FIELD_NAME,
  FIELD_ROW,
  NODE_FOR,
  VALUE_FOR,
  type FieldBuilderContract,
  type FieldNodeOptions,
  type ReportDefect,
} from '../../src/main.ts'

test.group('Types | block author | NODE_FOR', () => {
  test('ask for a role, and name a fallback role', ({ expectTypeOf }) => {
    expectTypeOf<FieldNodeOptions>().toEqualTypeOf<{
      role: FieldRole
      fallbackRole?: FieldRole | undefined
    }>()
    expectTypeOf<FieldRole>().toEqualTypeOf<'summary' | 'detail' | 'input'>()
  })

  test('refuse a role that is not registered', ({ expectTypeOf }) => {
    const emit = fields.boolean('isPaid')[NODE_FOR]

    expectTypeOf(emit).toBeCallableWith({ role: 'summary', fallbackRole: 'detail' })
    // @ts-expect-error 'print' is not a role until an app adds it
    expectTypeOf(emit).toBeCallableWith({ role: 'print' })
    // @ts-expect-error 'print' is not a role until an app adds it
    expectTypeOf(emit).toBeCallableWith({ role: 'summary', fallbackRole: 'print' })
    // @ts-expect-error a block names the role that it asks for
    expectTypeOf(emit).toBeCallableWith({})
  })

  test('emit a field node from any field builder', ({ expectTypeOf }) => {
    const field: FieldBuilderContract<string> = fields.number('stock')

    expectTypeOf(
      field[NODE_FOR]({ role: 'detail', fallbackRole: 'summary' })
    ).toEqualTypeOf<Field>()
  })

  test('read the name of a field as a literal', ({ expectTypeOf }) => {
    const field: FieldBuilderContract<'isPaid'> = fields.boolean('isPaid')

    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'isPaid'>()
  })
})

test.group('Types | block author | VALUE_FOR', () => {
  test('take a record, the node and the reporter, and return an unknown value', ({
    expectTypeOf,
  }) => {
    expectTypeOf<
      FieldBuilderContract<string, unknown, { isPaid: boolean }>[typeof VALUE_FOR]
    >().toEqualTypeOf<(record: { isPaid: boolean }, node: Field, report: ReportDefect) => unknown>()
    expectTypeOf<ReportDefect>().toEqualTypeOf<(reason: string) => undefined>()
  })

  test('accept the rows of the field, and refuse other rows', () => {
    type Order = { status: string }
    const field: FieldBuilderContract<'status', string, Order> = fields
      .text('status', { summaryVariant: 'badge' })
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : 'neutral' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const report: ReportDefect = () => undefined

    field[VALUE_FOR]({ status: 'paid' }, node, report)
    // @ts-expect-error a customer is not the row of this field
    field[VALUE_FOR]({ name: 'Ada' }, node, report)
  })

  test('refuse a reporter that does not return undefined', () => {
    const field = fields.boolean('isPaid')
    const node = field[NODE_FOR]({ role: 'summary' })

    // @ts-expect-error a reporter returns undefined, so a remapper can return what it gives back
    field[VALUE_FOR]({ isPaid: true }, node, (reason: string) => reason)
  })
})

test.group('Types | block author | fields of a block', () => {
  test('take each built-in field as any field builder', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('isPaid')).toExtend<FieldBuilderContract<string, unknown, never>>()
    expectTypeOf(fields.text('status')).toExtend<FieldBuilderContract<string, unknown, never>>()
    expectTypeOf(fields.number('total')).toExtend<FieldBuilderContract<string, unknown, never>>()
  })

  test('accept a field that reads a part of the row of the block', ({ expectTypeOf }) => {
    type Order = { status: string; total: number }
    const field = fields.text('status').configure((row: { status: string }) => ({
      tone: row.status === 'paid' ? 'success' : undefined,
    }))

    expectTypeOf(field).toExtend<FieldBuilderContract<string, unknown, Order>>()
  })

  test('refuse a field built for other rows', ({ expectTypeOf }) => {
    type Order = { status: string }
    type Customer = { plan: number }
    const field = fields.number('plan').configure((row: Customer) => ({ max: row.plan }))

    expectTypeOf(field).not.toExtend<FieldBuilderContract<string, unknown, Order>>()
  })

  test('carry the row type of the configure callback in FIELD_ROW', ({ expectTypeOf }) => {
    type Order = { status: string }
    const field = fields
      .text('status')
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : undefined }))

    expectTypeOf(field[FIELD_ROW]).toEqualTypeOf<((row: Order) => void) | undefined>()
  })

  test('carry an unknown row in FIELD_ROW when no callback names the row', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('isPaid')[FIELD_ROW]).toEqualTypeOf<
      ((row: unknown) => void) | undefined
    >()
  })

  test('refuse to read FIELD_ROW as the row of other records', () => {
    type Order = { status: string }
    type Customer = { plan: number }
    const field = fields.number('plan').configure((row: Customer) => ({ max: row.plan }))

    // @ts-expect-error the field reads customers, so it cannot read an order
    const readOrder: ((row: Order) => void) | undefined = field[FIELD_ROW]
    void readOrder
  })

  test('carry the value of the kind', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('isPaid')).toExtend<FieldBuilderContract<'isPaid', boolean>>()
    expectTypeOf(fields.text('status')).not.toExtend<FieldBuilderContract<'status', number>>()
  })
})

test.group('Types | block author | FieldBuilder', () => {
  test('give a field builder of an app the role and the variant of its node', ({
    expectTypeOf,
  }) => {
    class PaidFieldBuilder extends FieldBuilder {
      roleAndVariant(options: FieldNodeOptions) {
        return this.resolveRoleAndVariant('boolean', 'isPaid', options, {})
      }
    }

    expectTypeOf(new PaidFieldBuilder().roleAndVariant).returns.toEqualTypeOf<
      GetFieldRoleAndVariantFor<'boolean'>
    >()
  })

  test('refuse a kind that is not in the registry of fields', () => {
    class RatingFieldBuilder extends FieldBuilder {
      roleAndVariant(options: FieldNodeOptions) {
        // @ts-expect-error rating is not merged into Fields in this program
        return this.resolveRoleAndVariant('rating', 'stars', options, {})
      }
    }

    void RatingFieldBuilder
  })

  test('hide the role and the variant from a caller of the builder', ({ expectTypeOf }) => {
    class RatingFieldBuilder extends FieldBuilder {}

    // @ts-expect-error resolveRoleAndVariant is for the builder itself
    expectTypeOf(new RatingFieldBuilder().resolveRoleAndVariant).toBeFunction()
  })
})

test.group('Types | block author | errors', () => {
  test('throw E_MISSING_FIELD_REMAPPER with the role, the kind and the name', ({
    expectTypeOf,
  }) => {
    expectTypeOf(E_MISSING_FIELD_REMAPPER).toBeConstructibleWith(['print', 'rating', 'stars'])
    expectTypeOf(new E_MISSING_FIELD_REMAPPER(['print', 'rating', 'stars'])).toExtend<Exception>()
    // @ts-expect-error the message needs the role, the kind and the name
    new E_MISSING_FIELD_REMAPPER(['print'])
  })

  test('throw E_MISSING_BAR_MAX with the name of the field', ({ expectTypeOf }) => {
    expectTypeOf(E_MISSING_BAR_MAX).toBeConstructibleWith(['sent'])
    expectTypeOf(new E_MISSING_BAR_MAX(['sent'])).toExtend<Exception>()
    // @ts-expect-error the message needs the name of the field
    new E_MISSING_BAR_MAX([])
  })

  test('throw E_MISSING_SLIDER_RANGE with the name of the field', ({ expectTypeOf }) => {
    expectTypeOf(E_MISSING_SLIDER_RANGE).toBeConstructibleWith(['hours'])
    expectTypeOf(new E_MISSING_SLIDER_RANGE(['hours'])).toExtend<Exception>()
    // @ts-expect-error the message needs the name of the field
    new E_MISSING_SLIDER_RANGE([])
  })

  test('throw E_UNKNOWN_FIELD_REMAPPER_ROLE with the role', ({ expectTypeOf }) => {
    expectTypeOf(E_UNKNOWN_FIELD_REMAPPER_ROLE).toBeConstructibleWith(['print'])
    expectTypeOf(new E_UNKNOWN_FIELD_REMAPPER_ROLE(['print'])).toExtend<Exception>()
  })
})
