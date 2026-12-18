/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import {
  fields,
  FieldBuilder,
  type Field,
  type FieldBuilderContract,
  type FieldNodeOptions,
  type FieldRole,
  type GetFieldRoleAndVariantFor,
  type ReportDefect,
} from '../../src/main.ts'
import { FIELD_NAME, FIELD_ROW, NODE_FOR, VALUE_FOR } from '../../src/symbols.ts'

test.group('Types | block author | NODE_FOR', () => {
  test('specify a requested role and a fallback role', ({ expectTypeOf }) => {
    expectTypeOf<FieldNodeOptions>().toEqualTypeOf<{
      role: FieldRole
      fallbackRole?: FieldRole | undefined
    }>()
    expectTypeOf<FieldRole>().toEqualTypeOf<'summary' | 'detail' | 'input'>()
  })

  test('reject unregistered roles', ({ expectTypeOf }) => {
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

  test('preserve the field name as a string literal', ({ expectTypeOf }) => {
    const field: FieldBuilderContract<'isPaid'> = fields.boolean('isPaid')

    expectTypeOf(field[FIELD_NAME]).toEqualTypeOf<'isPaid'>()
  })
})

test.group('Types | block author | VALUE_FOR', () => {
  test('accept a record, node and defect reporter and return unknown', ({ expectTypeOf }) => {
    expectTypeOf<
      FieldBuilderContract<string, unknown, { isPaid: boolean }>[typeof VALUE_FOR]
    >().toEqualTypeOf<(record: { isPaid: boolean }, node: Field, report: ReportDefect) => unknown>()
    expectTypeOf<ReportDefect>().toEqualTypeOf<(reason: string) => undefined>()
  })

  test('restrict the builder to compatible records', () => {
    type Order = { status: string }
    const field: FieldBuilderContract<'status', string, Order> = fields
      .text('status', { summaryVariant: 'badge' })
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : 'neutral' }))
    const node = field[NODE_FOR]({ role: 'summary' })
    const report: ReportDefect = () => undefined

    field[VALUE_FOR]({ status: 'paid' }, node, report)
    void (() => {
      // @ts-expect-error a customer is not the row of this field
      field[VALUE_FOR]({ name: 'Ada' }, node, report)
    })
  })

  test('require the reporter to return undefined', () => {
    const field = fields.boolean('isPaid')
    const node = field[NODE_FOR]({ role: 'summary' })

    void (() => {
      // @ts-expect-error remappers rely on the reporter returning undefined
      field[VALUE_FOR]({ isPaid: true }, node, (reason: string) => reason)
    })
  })
})

test.group('Types | block author | fields of a block', () => {
  test('accept all built-in builders through FieldBuilderContract', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('isPaid')).toExtend<FieldBuilderContract<string, unknown, never>>()
    expectTypeOf(fields.text('status')).toExtend<FieldBuilderContract<string, unknown, never>>()
    expectTypeOf(fields.number('total')).toExtend<FieldBuilderContract<string, unknown, never>>()
  })

  test('accept a field that reads a subset of the block’s row', ({ expectTypeOf }) => {
    type Order = { status: string; total: number }
    const field = fields.text('status').configure((row: { status: string }) => ({
      tone: row.status === 'paid' ? 'success' : undefined,
    }))

    expectTypeOf(field).toExtend<FieldBuilderContract<string, unknown, Order>>()
  })

  test('reject builders for incompatible rows', ({ expectTypeOf }) => {
    type Order = { status: string }
    type Customer = { plan: number }
    const field = fields.number('plan').configure((row: Customer) => ({ max: row.plan }))

    expectTypeOf(field).not.toExtend<FieldBuilderContract<string, unknown, Order>>()
  })

  test('infer FIELD_ROW from the configure callback', ({ expectTypeOf }) => {
    type Order = { status: string }
    const field = fields
      .text('status')
      .configure((row: Order) => ({ tone: row.status === 'paid' ? 'success' : undefined }))

    expectTypeOf(field[FIELD_ROW]).toEqualTypeOf<((row: Order) => void) | undefined>()
  })

  test('default the FIELD_ROW parameter type to unknown when no callback specifies a row type', ({
    expectTypeOf,
  }) => {
    expectTypeOf(fields.boolean('isPaid')[FIELD_ROW]).toEqualTypeOf<
      ((row: unknown) => void) | undefined
    >()
  })

  test('reject an incompatible row type for FIELD_ROW', () => {
    type Order = { status: string }
    type Customer = { plan: number }
    const field = fields.number('plan').configure((row: Customer) => ({ max: row.plan }))

    // @ts-expect-error the field reads customers, so it cannot read an order
    const readOrder: ((row: Order) => void) | undefined = field[FIELD_ROW]
    void readOrder
  })

  test('preserve the field kind’s value type in FieldBuilderContract', ({ expectTypeOf }) => {
    expectTypeOf(fields.boolean('isPaid')).toExtend<FieldBuilderContract<'isPaid', boolean>>()
    expectTypeOf(fields.text('status')).not.toExtend<FieldBuilderContract<'status', number>>()
  })
})

test.group('Types | block author | FieldBuilder', () => {
  test('allow custom builders to resolve the node’s role and variant', ({ expectTypeOf }) => {
    class PaidFieldBuilder extends FieldBuilder {
      roleAndVariant(options: FieldNodeOptions) {
        return this.resolveRoleAndVariant('boolean', 'isPaid', options, {})
      }
    }

    expectTypeOf(new PaidFieldBuilder().roleAndVariant).returns.toEqualTypeOf<
      GetFieldRoleAndVariantFor<'boolean'>
    >()
  })

  test('reject unregistered field kinds', () => {
    class RatingFieldBuilder extends FieldBuilder {
      roleAndVariant(options: FieldNodeOptions) {
        // @ts-expect-error rating is not merged into Fields in this program
        return this.resolveRoleAndVariant('rating', 'stars', options, {})
      }
    }

    void RatingFieldBuilder
  })

  test('keep role and variant resolution private to the builder', ({ expectTypeOf }) => {
    class RatingFieldBuilder extends FieldBuilder {}

    // @ts-expect-error resolveRoleAndVariant is for the builder itself
    expectTypeOf(new RatingFieldBuilder().resolveRoleAndVariant).toBeFunction()
  })
})
