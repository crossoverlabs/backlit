/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { test } from '@japa/runner'

import { panel } from '../src/builders/panel.ts'
import { section } from '../src/builders/section.ts'
import { ConditionBuilder } from '../src/builders/condition.ts'
import { FormBuilder } from '../src/builders/form.ts'
import { fields } from '../src/builders/fields/main.ts'
import { zone } from '../src/builders/zone.ts'
import { widgets } from '../src/builders/widgets/main.ts'
import { RequestContext } from '../src/request_context.ts'
import { defineResource } from '../src/resource.ts'
import { E_CONDITION_PATH_WITHOUT_FIELD } from '../src/errors.ts'
import { RESOLVE, TO_NODE } from '../src/symbols.ts'
import type { DataPath, GetValueAtPath } from '../src/types/conditions.ts'

type OrderInput = {
  account?: {
    type: 'person' | 'company'
  }
  status: 'draft' | 'placed' | 'cancelled'
  title: string
  requiredSuffix: string
  estimate: number | null
  budget: number
  maximumTagCount: number
  tags: string[]
  blockedTags: string[]
  shipPackage: boolean
  channel: string
  lines: {
    quantity: number
    isGift: boolean
    productId?: string
  }[]
  tuple: readonly [{ code: string }, { count: number }]
  choice: { text: string } | { count: number }
  mixed: string | number
  otherMixed: string | number
  anything: any
}

const ctx = () => new RequestContext({ kind: 'view' as const, resource: 'orders', name: 'create' })

/**
 * A form with a field for every scalar path the tests read: a condition path
 * must have a control in the form ([[0152]]). The scalar arrays have no field
 * kind of their own yet, so their builders register untyped.
 */
function orderForm() {
  const form = new FormBuilder<OrderInput>('orders', 'place')
  const tag = <const Value extends string>(value: Value) => ({ value, label: value })

  form.fields(
    fields.group('account', [fields.enum('type', [tag('person'), tag('company')])]),
    fields.enum('status', [tag('draft'), tag('placed'), tag('cancelled')]),
    fields.text('title'),
    fields.text('requiredSuffix'),
    fields.number('estimate'),
    fields.number('budget'),
    fields.number('maximumTagCount'),
    fields.boolean('shipPackage'),
    fields.text('channel'),
    ...([
      fields.enum('tags', [tag('priority'), tag('express'), tag('blocked')], {
        cardinality: 'many',
      }),
      fields.enum('blockedTags', [tag('priority'), tag('express')], { cardinality: 'many' }),
    ] as never[])
  )
  form.repeater('lines', [
    fields.number('quantity'),
    fields.boolean('isGift'),
    fields.text('productId'),
  ])

  return form
}

test.group('Conditions | protocol', () => {
  test('emit equality, order, membership, text, array, and length predicates', ({ assert }) => {
    const form = orderForm()

    assert.deepEqual(
      [
        form.when('status').equals('placed'),
        form.when('status').doesNotEqual('cancelled'),
        form.when('estimate').isGreaterThan(0),
        form.when('estimate').isAtLeast(100),
        form.when('estimate').isLessThan(form.ref('budget')),
        form.when('budget').isAtMost(10_000),
        form.when('status').isOneOf(['draft', 'placed']),
        form.when('status').isNoneOf(['cancelled']),
        form.when('title').containsText('urgent'),
        form.when('title').startsWith('PO-'),
        form.when('title').endsWith(form.ref('requiredSuffix')),
        form.when('tags').contains('priority'),
        form.when('tags').containsAny(['priority', 'express']),
        form.when('tags').containsAll(form.ref('blockedTags')),
        form.when('tags').lengthEquals(3),
        form.when('title').lengthIsGreaterThan(20),
        form.when('tags').lengthIsAtLeast(1),
        form.when('title').lengthIsLessThan(500),
        form.when('tags').lengthIsAtMost(form.ref('maximumTagCount')),
      ].map((condition) => condition[TO_NODE]()),
      [
        predicate('status', 'eq', { value: 'placed' }),
        predicate('status', 'neq', { value: 'cancelled' }),
        predicate('estimate', 'gt', { value: 0 }),
        predicate('estimate', 'gte', { value: 100 }),
        predicate('estimate', 'lt', { path: 'budget' }),
        predicate('budget', 'lte', { value: 10_000 }),
        predicate('status', 'in', { value: ['draft', 'placed'] }),
        predicate('status', 'not-in', { value: ['cancelled'] }),
        predicate('title', 'text-contains', { value: 'urgent' }),
        predicate('title', 'text-starts-with', { value: 'PO-' }),
        predicate('title', 'text-ends-with', { path: 'requiredSuffix' }),
        predicate('tags', 'array-contains', { value: 'priority' }),
        predicate('tags', 'array-overlaps', { value: ['priority', 'express'] }),
        predicate('tags', 'array-contains-all', { path: 'blockedTags' }),
        predicate('tags', 'length-eq', { value: 3 }),
        predicate('title', 'length-gt', { value: 20 }),
        predicate('tags', 'length-gte', { value: 1 }),
        predicate('title', 'length-lt', { value: 500 }),
        predicate('tags', 'length-lte', { path: 'maximumTagCount' }),
      ]
    )
  })

  test('emit all direct value-state predicates', ({ assert }) => {
    const form = orderForm()

    assert.deepEqual(
      [
        form.when('title').isMissing(),
        form.when('title').isPresent(),
        form.when('title').isNull(),
        form.when('title').isNotNull(),
        form.when('title').isEmpty(),
        form.when('title').isNotEmpty(),
        form.when('title').isFilled(),
        form.when('title').isUnfilled(),
      ].map((condition) => condition[TO_NODE]()),
      ['missing', 'present', 'null', 'not-null', 'empty', 'not-empty', 'filled', 'unfilled'].map(
        (op) => ({ kind: 'condition-predicate', path: 'title', op })
      )
    )
  })

  test('map ranges and quantifier none to existing protocol nodes', ({ assert }) => {
    const form = orderForm()

    assert.deepEqual(form.when('estimate').isBetween(100, form.ref('budget'))[TO_NODE](), {
      kind: 'condition-group',
      op: 'all',
      conditions: [
        predicate('estimate', 'gte', { value: 100 }),
        predicate('estimate', 'lte', { path: 'budget' }),
      ],
    })

    assert.deepEqual(
      form
        .when('lines')
        .none((row) => row.when('productId').isUnfilled())
        [TO_NODE](),
      {
        kind: 'condition-group',
        op: 'none',
        conditions: [
          {
            kind: 'condition-quantifier',
            path: 'lines',
            op: 'some',
            condition: { kind: 'condition-predicate', path: 'productId', op: 'unfilled' },
          },
        ],
      }
    )
  })

  test('keep recursive groups and row-relative quantifier paths', ({ assert }) => {
    const form = orderForm()
    const condition = form.none(
      form.any(
        form.all(form.when('status').equals('placed'), form.when('tags').contains('blocked')),
        form
          .when('lines')
          .some((row) =>
            row.all(row.when('quantity').isGreaterThan(0), row.when('isGift').equals(true))
          ),
        form.when('lines').every((row) => row.when('productId').isFilled())
      )
    )

    assert.deepInclude(condition[TO_NODE](), {
      kind: 'condition-group',
      op: 'none',
    })
    assert.deepInclude(condition[TO_NODE](), {
      conditions: [
        {
          kind: 'condition-group',
          op: 'any',
          conditions: [
            {
              kind: 'condition-group',
              op: 'all',
              conditions: [
                predicate('status', 'eq', { value: 'placed' }),
                predicate('tags', 'array-contains', { value: 'blocked' }),
              ],
            },
            {
              kind: 'condition-quantifier',
              path: 'lines',
              op: 'some',
              condition: {
                kind: 'condition-group',
                op: 'all',
                conditions: [
                  predicate('quantity', 'gt', { value: 0 }),
                  predicate('isGift', 'eq', { value: true }),
                ],
              },
            },
            {
              kind: 'condition-quantifier',
              path: 'lines',
              op: 'every',
              condition: { kind: 'condition-predicate', path: 'productId', op: 'filled' },
            },
          ],
        },
      ],
    })
  })
})

test.group('Conditions | remapping', () => {
  test('remap literals through form fields and leave path operands unchanged', async ({
    assert,
  }) => {
    type Input = {
      startsAt: string
      endsAt: string
      schedule: { startsAt: string }
      channel: string
    }

    const form = new FormBuilder<Input>('events', 'schedule')
    const startsAt = fields.date('startsAt')
    const endsAt = fields.date('endsAt')
    const schedule = fields.group('schedule', [fields.date('startsAt')])

    form.setContent([
      panel([]).revealWhen(
        form.all(
          form.when('startsAt').isOneOf(['2026-09-02', '2026-09-03']),
          form.when('startsAt').isLessThan(form.ref('endsAt')),
          form.when('schedule.startsAt').equals('2026-09-04'),
          form.when('channel').equals('partner')
        )
      ),
      form.fields(
        startsAt.revealWhen(form.when('endsAt').equals('2026-09-01')),
        endsAt,
        schedule,
        fields.text('channel')
      ),
    ])

    const node = await form[RESOLVE](ctx())
    const conditionedPanel = node.slots.content[0]
    const run = node.slots.content[1]

    assert.equal(run?.kind, 'form-fields')
    assert.deepEqual(run?.kind === 'form-fields' ? run.fields[0]?.reveal : undefined, {
      kind: 'condition-predicate',
      path: 'endsAt',
      op: 'eq',
      right: { value: '2026-09-01T00:00:00.000Z' },
    })
    assert.equal(conditionedPanel?.kind, 'panel')
    assert.deepEqual(conditionedPanel?.kind === 'panel' ? conditionedPanel.reveal : undefined, {
      kind: 'condition-group',
      op: 'all',
      conditions: [
        predicate('startsAt', 'in', {
          value: ['2026-09-02T00:00:00.000Z', '2026-09-03T00:00:00.000Z'],
        }),
        predicate('startsAt', 'lt', { path: 'endsAt' }),
        predicate('schedule.startsAt', 'eq', { value: '2026-09-04T00:00:00.000Z' }),
        predicate('channel', 'eq', { value: 'partner' }),
      ],
    })
  })
})

test.group('Conditions | field check', () => {
  type Input = {
    status: string
    note: string
    estimate: number
    budget: number
    lines: { quantity: number }[]
    posts: { title: string }[]
  }

  const POSTS = defineResource('posts', [fields.text('id'), fields.text('title')])

  function eventForm() {
    return new FormBuilder<Input>('events', 'schedule')
  }

  test('reject a left path with no field at resolve', async ({ assert }) => {
    const form = eventForm()
    form.setContent([
      form.fields(fields.text('note').revealWhen(form.when('status').equals('placed'))),
    ])

    await assert.rejects(
      () => form[RESOLVE](ctx()),
      'The condition path "status" has no field in the form. A condition reads only what a ' +
        'control in the form writes. Place a field for it, or a hidden field for a value the ' +
        'person never edits.'
    )
  })

  test('reject a value-state path and a ref path with no field', ({ assert }) => {
    const form = eventForm()
    form.fields(fields.number('estimate'))

    assert.throws(() => form.when('status').isFilled()[TO_NODE](), E_CONDITION_PATH_WITHOUT_FIELD)
    assert.throws(
      () => form.when('estimate').isLessThan(form.ref('budget'))[TO_NODE](),
      E_CONDITION_PATH_WITHOUT_FIELD
    )
  })

  test('reject a has field, which draws no control', ({ assert }) => {
    const form = eventForm()
    form.fields(fields.has('posts', () => POSTS, { display: 'title' }))

    assert.throws(
      () => form.when('posts').isFilled()[TO_NODE](),
      /"posts" is a has field, which draws no control/
    )
  })

  test('accept a field placed after the condition was authored', async ({ assert }) => {
    const form = eventForm()
    const condition = form.when('status').equals('placed')

    form.setContent([
      panel([]).revealWhen(condition),
      form.fields(fields.text('status'), fields.text('note').revealWhen(condition)),
    ])

    const node = await form[RESOLVE](ctx())
    assert.deepEqual(
      node.slots.content[0]?.kind === 'panel' ? node.slots.content[0].reveal : undefined,
      predicate('status', 'eq', { value: 'placed' })
    )
  })

  test('check a quantifier against a repeater and its row template', ({ assert }) => {
    const form = eventForm()
    const someLine = form
      .when('lines')
      .some((row) => row.when('quantity').isGreaterThan(row.ref('quantity')))

    assert.throws(() => someLine[TO_NODE](), /"lines" has no repeater in the form/)

    form.repeater('lines', [fields.number('quantity')])

    assert.deepEqual(someLine[TO_NODE](), {
      kind: 'condition-quantifier',
      path: 'lines',
      op: 'some',
      condition: predicate('quantity', 'gt', { path: 'quantity' }),
    })
    assert.throws(
      () =>
        form
          .when('lines')
          .every((row) => row.when('quantity').isAtLeast(row.ref('minimum' as never)))
          [TO_NODE](),
      /"lines.0.minimum" has no field in the form/
    )
  })
})

test.group('Conditions | attachments', () => {
  test('keep group children as builders until the field becomes a node', ({ assert }) => {
    class TrackedCondition extends ConditionBuilder<OrderInput> {
      calls = 0

      constructor() {
        super()
      }

      override [TO_NODE]() {
        this.calls++
        return {
          kind: 'condition-predicate',
          path: 'status',
          op: 'eq',
          right: { value: 'placed' },
        } as const
      }
    }

    const condition = new TrackedCondition()
    const field = fields.text('title').revealWhen(orderForm().all(condition))

    assert.equal(condition.calls, 0)
    assert.deepEqual(field[TO_NODE](ctx()).reveal, {
      kind: 'condition-group',
      op: 'all',
      conditions: [
        {
          kind: 'condition-predicate',
          path: 'status',
          op: 'eq',
          right: { value: 'placed' },
        },
      ],
    })
    assert.equal(condition.calls, 1)
  })

  test('replace repeated attachments and keep field declarations immutable', async ({
    assert,
    expectTypeOf,
  }) => {
    const form = orderForm()
    const first = form.when('status').equals('draft')
    const second = form.when('status').equals('placed')
    const enabled = form.when('shipPackage').equals(true)
    const blockEnabled = form.when('estimate').isFilled()
    const declared = fields.text('title')
    const conditioned = declared.revealWhen(first).enableWhen(enabled).revealWhen(second)

    expectTypeOf(conditioned).toEqualTypeOf<typeof declared>()

    const block = form
      .fields(conditioned, fields.text('channel'))
      .revealWhen(first)
      .revealWhen(second)
      .enableWhen(blockEnabled)
    const box = panel([block]).revealWhen(first).revealWhen(second)
    const band = section('Order').setContent([box]).revealWhen(first).revealWhen(second)
    form.setContent([band])

    assert.notProperty(declared[TO_NODE](), 'reveal')
    assert.notProperty(declared[TO_NODE](), 'enable')

    const node = await form[RESOLVE](ctx())
    const sectionNode = node.slots.content[0]
    assert.equal(sectionNode?.kind, 'section')
    if (sectionNode?.kind !== 'section') {
      return
    }

    assert.deepEqual(sectionNode.reveal, second[TO_NODE]())
    assert.notProperty(sectionNode, 'enable')

    const panelNode = sectionNode.slots.content[0]
    assert.equal(panelNode?.kind, 'panel')
    if (panelNode?.kind !== 'panel') {
      return
    }

    assert.deepEqual(panelNode.reveal, second[TO_NODE]())
    assert.notProperty(panelNode, 'enable')

    const blockNode = panelNode.slots.content[0]
    assert.equal(blockNode?.kind, 'form-fields')
    if (blockNode?.kind !== 'form-fields') {
      return
    }

    // The block's enable condition reaches each field that has none of its
    // own; a field's own condition wins.
    assert.deepEqual(blockNode.reveal, second[TO_NODE]())
    assert.notProperty(blockNode, 'enable')
    assert.deepEqual(blockNode.fields[0]?.reveal, second[TO_NODE]())
    assert.deepEqual(blockNode.fields[0]?.enable, enabled[TO_NODE]())
    assert.notProperty(blockNode.fields[1], 'reveal')
    assert.deepEqual(blockNode.fields[1]?.enable, blockEnabled[TO_NODE]())
  })
})

test.group('Conditions | types', () => {
  test('type nested object, array, tuple, union, and fieldless paths', ({ expectTypeOf }) => {
    expectTypeOf<'account'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'account.type'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'lines'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'lines.0.quantity'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'tuple.0.code'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'tuple.1.count'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'choice.text'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'choice.count'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'channel'>().toExtend<DataPath<OrderInput>>()
    expectTypeOf<'anything.value'>().not.toExtend<DataPath<OrderInput>>()
    expectTypeOf<'tuple.2'>().not.toExtend<DataPath<OrderInput>>()
    expectTypeOf<'account.missing'>().not.toExtend<DataPath<OrderInput>>()

    expectTypeOf<GetValueAtPath<OrderInput, 'account.type'>>().toEqualTypeOf<
      'person' | 'company' | undefined
    >()
    expectTypeOf<GetValueAtPath<OrderInput, 'lines.0.quantity'>>().toEqualTypeOf<
      number | undefined
    >()
  })

  test('offer methods only for compatible selected values', ({ expectTypeOf }) => {
    const form = orderForm()

    expectTypeOf(form.when('estimate')).toHaveProperty('isGreaterThan')
    expectTypeOf(form.when('estimate')).not.toHaveProperty('containsText')
    expectTypeOf(form.when('title')).toHaveProperty('containsText')
    expectTypeOf(form.when('title')).toHaveProperty('lengthEquals')
    expectTypeOf(form.when('tags')).toHaveProperty('containsAny')
    expectTypeOf(form.when('lines')).toHaveProperty('some')
    expectTypeOf(form.when('shipPackage')).toHaveProperty('equals')
    expectTypeOf(form.when('shipPackage')).not.toHaveProperty('isGreaterThan')
    expectTypeOf(form.when('anything')).not.toHaveProperty('equals')

    form.when('mixed').equals(form.ref('otherMixed'))
  })

  test('reject incompatible paths, operands, operations, groups, and attachments', () => {
    const form = orderForm()

    if (Date.now() < 0) {
      // @ts-expect-error the path does not exist
      form.when('account.kind')
      // @ts-expect-error the literal is outside the selected union
      form.when('status').equals('paid')
      // @ts-expect-error a number path cannot compare with a string literal
      form.when('budget').equals('large')
      // @ts-expect-error a number path cannot compare with a string path
      form.when('budget').equals(form.ref('status'))
      // @ts-expect-error a hand-written protocol operand is not a form.ref value
      form.when('budget').equals({ path: 'estimate' })
      // @ts-expect-error null uses the direct state operation
      form.when('estimate').equals(null)
      // @ts-expect-error text methods do not exist on number paths
      form.when('budget').containsText('10')
      // @ts-expect-error array methods do not exist on string paths
      form.when('title').containsAny(['urgent'])
      // @ts-expect-error ordered methods do not exist on Boolean paths
      form.when('shipPackage').isGreaterThan(true)
      // @ts-expect-error quantifiers exist only on object-array paths
      form.when('budget').some((row) => row.when('value').isFilled())
      // @ts-expect-error groups are non-empty
      form.all()
      // @ts-expect-error zones cannot carry direct form conditions
      zone('summary', () => widgets.stat('Total', '1')).revealWhen(
        form.when('status').equals('placed')
      )
      // @ts-expect-error raw protocol conditions are not SDK authoring values
      fields.text('title', { reveal: form.when('status').equals('placed')[TO_NODE]() })
    }
  })
})

function predicate(path: string, op: string, right: { value: unknown } | { path: string }) {
  return { kind: 'condition-predicate', path, op, right }
}
