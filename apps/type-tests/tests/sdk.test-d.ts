import { expectTypeOf, test } from 'vitest'
import type {
  CalloutBlock,
  Field,
  FieldRole,
  GetFieldRoleAndVariantFor,
  GetFieldVariantsFor,
  NumberField,
  NumberFormat,
  NumberRecordValue,
  RefreshResponse,
  SuccessResponse,
  TextField,
  Tone,
  ZoneAddress,
  ZoneNode,
} from '@usebacklit/protocol'
import {
  blocks,
  BlocksFactory,
  builtinRemappers,
  CalloutBuilder,
  defineApp,
  defineResource,
  fields,
  FieldRemappers,
  TO_NODE,
  ZoneEmbedBuilder,
  type BacklitResponse,
  type BlockBuilderContract,
  type Context,
  type Defect,
  type DefectReporter,
  type FieldBuilderContract,
  type FieldRemapperEntry,
  type FieldRemapperMap,
  type GetFieldRoleOptionsFor,
  type HandlerContext,
} from '@usebacklit/sdk'
import { NODE_FOR, TO_NODE as SUBPATH_TO_NODE } from '@usebacklit/sdk/symbols'

import type { NoteBlock, RatingField } from '../src/protocol.ts'
import type { NoteBlockBuilder, RatingFieldBuilder } from '../src/sdk.ts'

test('adds the merged kind, role, variant and tone to the protocol', () => {
  expectTypeOf<Field['kind']>().toEqualTypeOf<'boolean' | 'text' | 'number' | 'rating'>()
  expectTypeOf<Extract<Field, { kind: 'rating' }>>().toEqualTypeOf<RatingField>()
  expectTypeOf<FieldRole>().toEqualTypeOf<'summary' | 'detail' | 'input' | 'print'>()
  expectTypeOf<GetFieldVariantsFor<'summary', 'boolean'>>().toEqualTypeOf<
    'check' | 'badge' | 'dot'
  >()
  expectTypeOf<Tone>().toEqualTypeOf<
    'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'brand'
  >()
})

test('infers the allowed variants for each rating and boolean role and omits variant for printed text', () => {
  expectTypeOf<GetFieldRoleAndVariantFor<'rating'>>().toEqualTypeOf<
    | { role: 'summary'; variant: 'stars' | 'number' }
    | { role: 'detail'; variant: 'stars' | 'number' }
    | { role: 'input' }
  >()
  expectTypeOf<GetFieldRoleAndVariantFor<'boolean'>>().toEqualTypeOf<
    | { role: 'summary'; variant: 'check' | 'badge' | 'dot' }
    | { role: 'detail'; variant: 'check' | 'badge' }
    | { role: 'input'; variant: 'checkbox' | 'toggle' }
    | { role: 'print'; variant: 'yes_no' | 'check' }
  >()
  expectTypeOf<Extract<TextField, { role: 'print' }>>().not.toHaveProperty('variant')
})

test('field options restrict variants to those registered for each role', () => {
  expectTypeOf<GetFieldRoleOptionsFor<'boolean'>>().toEqualTypeOf<{
    summaryVariant?: 'check' | 'badge' | 'dot'
    detailVariant?: 'check' | 'badge'
    inputVariant?: 'checkbox' | 'toggle'
    printVariant?: 'yes_no' | 'check'
  }>()
  expectTypeOf<GetFieldRoleOptionsFor<'rating'>>().toEqualTypeOf<{
    summaryVariant?: 'stars' | 'number'
    detailVariant?: 'stars' | 'number'
  }>()

  fields.boolean('isPaid', { summaryVariant: 'dot', printVariant: 'yes_no' })
  // @ts-expect-error 'dot' is a Summary role variant, not a Detail role variant
  fields.boolean('isPaid', { detailVariant: 'dot' })
  // @ts-expect-error a text field has no variants in the print role
  fields.text('status', { printVariant: 'plain' })
})

test('accepts the merged tone, and refuses a tone that is not merged', () => {
  fields.text('plan', { tone: 'brand' })
  fields.text('plan').configure(() => ({ tone: 'brand' }))

  // @ts-expect-error 'sky' is not a registered tone
  fields.text('plan', { tone: 'sky' })
  // @ts-expect-error 'sky' is not a registered tone
  fields.text('plan').configure(() => ({ tone: 'sky' }))
})

test('builds a field of the merged kind through the factory', () => {
  const field = fields.rating('stars', { max: 5, summaryVariant: 'number' })

  expectTypeOf(field).toEqualTypeOf<RatingFieldBuilder<'stars'>>()
  expectTypeOf(field).toExtend<FieldBuilderContract<string, unknown, never>>()
  expectTypeOf(field[NODE_FOR]).returns.toEqualTypeOf<RatingField>()
  // @ts-expect-error a rating has no variants in the input role
  fields.rating('stars', { inputVariant: 'slider' })
})

test('asks for the merged role, with a fallback role', () => {
  expectTypeOf(fields.boolean('isPaid')[NODE_FOR]).toBeCallableWith({
    role: 'print',
    fallbackRole: 'summary',
  })
})

test('requires an entry for the merged kind in each role map that supports it', () => {
  expectTypeOf<keyof FieldRemapperMap<'summary'>>().toEqualTypeOf<
    'boolean' | 'text' | 'number' | 'rating'
  >()
  expectTypeOf<keyof FieldRemapperMap<'print'>>().toEqualTypeOf<'boolean' | 'text' | 'number'>()

  const registry = new FieldRemappers()
  // @ts-expect-error the built-in map has no entry for the rating kind of the app
  registry.registerRole('summary', builtinRemappers.summary)
})

test('a field kind without variants in a role rejects defaultVariant', () => {
  expectTypeOf<FieldRemapperEntry<'input', 'rating'>['defaultVariant']>().toEqualTypeOf<undefined>()
  expectTypeOf<FieldRemapperEntry<'print', 'text'>['defaultVariant']>().toEqualTypeOf<undefined>()

  const registry = new FieldRemappers()
  registry.registerRemappers('input', {
    rating: {
      remap: (value) => value,
      // @ts-expect-error a rating has no variants in the input role
      defaultVariant: 'stars',
    },
  })
})

test('reuses a built-in remapper in the merged role', () => {
  const registry = new FieldRemappers()

  registry.registerRole('print', {
    boolean: { remap: builtinRemappers.detail.boolean.remap, defaultVariant: 'check' },
    text: { remap: builtinRemappers.summary.text.remap },
    number: { remap: builtinRemappers.detail.number.remap, defaultVariant: 'bar' },
  })
  registry.registerRemappers('print', {
    text: { remap: builtinRemappers.summary.text.remap },
  })
})

test('refuses a default variant of another role when it reuses a built-in remapper', () => {
  const registry = new FieldRemappers()

  registry.registerRemappers('print', {
    // @ts-expect-error 'badge' is not a Print role variant of a boolean
    boolean: { remap: builtinRemappers.summary.boolean.remap, defaultVariant: 'badge' },
  })
})

test('allows the bar variant in the print role with or without max', () => {
  fields.number('pages', { printVariant: 'bar', max: 300 })
  fields.number('pages', { summaryVariant: 'plain', printVariant: 'bar', max: 300 })
  fields.number('done', { format: 'percent', printVariant: 'bar' })
  fields.number('pages', { max: 300 }).configure({ printVariant: 'bar', max: 300 })
  fields.number('pages', { printVariant: 'bar' })
  fields.number('pages', { summaryVariant: 'plain', printVariant: 'bar' })
  fields.number('pages', { max: 300 }).configure({ printVariant: 'bar' })
})

test('adds the merged number format with its options', () => {
  expectTypeOf<NumberFormat>().toEqualTypeOf<
    'integer' | 'identifier' | 'percent' | 'currency' | 'unit' | 'fileSize' | 'duration' | 'rank'
  >()

  fields.number('position', { format: 'rank', ordinal: true, max: 100 })
  fields.number('position', { format: 'rank' }).configure(() => ({ ordinal: false }))
  // @ts-expect-error a position is a whole number, so it has no fraction digits
  fields.number('position', { format: 'rank', decimals: 2 })
  // @ts-expect-error ordinal applies only to the rank format
  fields.number('position', { ordinal: true })
})

test('rank fields and record values accept ordinal, and rank values reject decimals', () => {
  const position: NumberField = {
    kind: 'number',
    name: 'position',
    label: 'Position',
    role: 'summary',
    variant: 'plain',
    format: 'rank',
    ordinal: true,
  }
  const share: NumberField = {
    kind: 'number',
    name: 'share',
    label: 'Share',
    role: 'summary',
    variant: 'plain',
    format: 'percent',
    // @ts-expect-error ordinal applies only to the rank format
    ordinal: true,
  }
  const value: NumberRecordValue<'rank'> = { value: 3, ordinal: true }
  // @ts-expect-error a position is a whole number, so it has no fraction digits
  const withDecimals: NumberRecordValue<'rank'> = { value: 3, decimals: 2 }
  void position
  void share
  void value
  void withDecimals
})

test('allows any registered variant independently of number format', () => {
  fields.number('orderId', { format: 'identifier', printVariant: 'plain' })
  fields.number('orderId', { format: 'identifier', printVariant: 'bar', max: 500 })
  fields.number('orderId', { format: 'identifier' }).configure({ printVariant: 'bar', max: 500 })
})

test('builds callout and custom blocks through BlocksFactory and TO_NODE', () => {
  expectTypeOf(TO_NODE).toEqualTypeOf<typeof SUBPATH_TO_NODE>()
  expectTypeOf(blocks).toEqualTypeOf<BlocksFactory>()

  const warning = blocks.callout('Payment overdue', {
    description: 'Send a reminder.',
    tone: 'brand',
  })
  expectTypeOf(warning).toEqualTypeOf<CalloutBuilder>()
  expectTypeOf(warning).toExtend<BlockBuilderContract<CalloutBlock>>()
  expectTypeOf(warning).toExtend<BlockBuilderContract>()
  expectTypeOf(warning[TO_NODE]).returns.toEqualTypeOf<Promise<CalloutBlock>>()
  expectTypeOf(warning.clone()).toEqualTypeOf<CalloutBuilder>()

  // @ts-expect-error -- 'sky' is not a registered tone
  blocks.callout('Payment overdue', { tone: 'sky' })

  const note = blocks.note('Totals')
  expectTypeOf(note).toEqualTypeOf<NoteBlockBuilder>()
  expectTypeOf(note).toExtend<BlockBuilderContract<NoteBlock>>()
  expectTypeOf(note).toExtend<BlockBuilderContract>()
  expectTypeOf(note[TO_NODE]).returns.toEqualTypeOf<Promise<NoteBlock>>()
})

test('requires block builders in view/zone handlers and async ctx.success', () => {
  const invoices = defineResource('invoices')
  invoices.view('index').use(() => [blocks.callout('Invoices'), blocks.note('Summary')])
  invoices.zone('totals').use(async (ctx) => {
    expectTypeOf(ctx.success(blocks.callout('Totals'))).toEqualTypeOf<Promise<SuccessResponse>>()
    return blocks.note('Totals')
  })

  void (() => {
    // @ts-expect-error -- raw CalloutBlock is rejected by view handlers
    invoices.view('raw').use(() => ({ kind: 'callout', title: 'Raw' }))
    // @ts-expect-error -- raw NoteBlock is rejected by zone handlers
    invoices.zone('raw').use(() => ({ kind: 'note', title: 'Raw', slots: { content: [] } }))
  })
})

test('types defineApp onDefect with Defect and merged Context', () => {
  const onDefect: DefectReporter = (defect, ctx) => {
    expectTypeOf(defect).toEqualTypeOf<Defect>()
    expectTypeOf(ctx).toEqualTypeOf<Context>()
    expectTypeOf(ctx.tenant).toEqualTypeOf<string | undefined>()
  }

  defineApp({
    title: 'Acme admin',
    resources: {},
    home: { resource: 'invoices', view: 'index' } as never,
    navigation: [],
    onDefect,
  })
})

test('embeds zones with typed embedData and refreshes current or addressed zones from the built sdk', () => {
  const invoices = defineResource('invoices')
  const payments = invoices
    .zone('payments', ['id'])
    .embedData<{ total: number }>()
    .use((ctx) => {
      expectTypeOf(ctx.embedData).toEqualTypeOf<{ total: number } | undefined>()
      return blocks.callout(`Total: ${ctx.embedData?.total ?? 0}`)
    })
  const summary = invoices.zone('summary').use(() => blocks.callout('Summary'))

  const embedded = blocks.embed(payments, ['42'], { total: 500 })
  expectTypeOf(embedded).toEqualTypeOf<ZoneEmbedBuilder>()
  expectTypeOf(embedded).toExtend<BlockBuilderContract<ZoneNode>>()
  expectTypeOf(blocks.embed(summary)).toEqualTypeOf<ZoneEmbedBuilder>()

  void (() => {
    // @ts-expect-error -- embedData is required when undefined is not assignable to Data
    blocks.embed(payments, ['42'])
    // @ts-expect-error -- undeclared embedData refuses a third argument
    blocks.embed(summary, [], { extra: true })
  })

  invoices.action('recalculate', ['id']).use((ctx) => {
    expectTypeOf(ctx.sourceZone).toEqualTypeOf<ZoneAddress | undefined>()
    expectTypeOf(ctx.refreshCurrentZone()).toEqualTypeOf<RefreshResponse>()
    expectTypeOf(ctx.refreshZone(payments, [ctx.params.id])).toEqualTypeOf<RefreshResponse>()
    return ctx.refreshCurrentZone()
  })
})

test('types ZoneDefinition.render as ZoneNode or BacklitResponse and execute as BacklitResponse in built sdk', () => {
  type Invoice = { total: number }
  const invoices = defineResource('invoices')
  const totals = invoices.zone('totals').use(() => blocks.callout('Totals'))
  const payments = invoices
    .zone('payments', ['id'])
    .embedData<Invoice>()
    .use((ctx) => blocks.callout(ctx.params.id))

  expectTypeOf(totals.render).toEqualTypeOf<
    (ctx: HandlerContext<[], undefined>) => Promise<ZoneNode | BacklitResponse>
  >()
  expectTypeOf(payments.render).toEqualTypeOf<
    (ctx: HandlerContext<readonly ['id'], Invoice>) => Promise<ZoneNode | BacklitResponse>
  >()
  expectTypeOf(payments.execute).toEqualTypeOf<
    (ctx: HandlerContext<readonly ['id'], Invoice>) => Promise<BacklitResponse>
  >()

  const checkRenderNarrowing = async (
    paymentsContext: HandlerContext<readonly ['id'], Invoice>,
    totalsContext: HandlerContext<[], undefined>
  ) => {
    const rendered = await payments.render(paymentsContext)
    // @ts-expect-error -- render may return a non-success BacklitResponse
    const asZoneNode: ZoneNode = rendered
    // @ts-expect-error -- render may return a rendered ZoneNode
    const asBacklitResponse: BacklitResponse = rendered
    // @ts-expect-error -- render requires matching params and embedData on ctx
    await payments.render(totalsContext)
    void asZoneNode
    void asBacklitResponse
  }
  void checkRenderNarrowing
})
