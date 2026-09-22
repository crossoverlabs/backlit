import { z } from 'zod'
import {
  blocks,
  defineFilters,
  definePaginator,
  defineResource,
  defineSorter,
  fields,
  filters,
  linkTo,
  optionsVia,
  submitTo,
  visitTo,
  type ViewDefinition,
} from '@backlit/sdk'

import agents from './agents.ts'
import contacts from './contacts.ts'
import properties from './properties.ts'
import { rupees, rejectWith } from './support.ts'
import { viewingScheduleFor } from './viewings.ts'
import lostReasons, { lostReasonsLookup } from './lost_reasons.ts'
import { services, repositories } from '../container.ts'
import { dealStage, offerSide, partyRole, offerStatus, timelineEntryKind } from '../enums/main.ts'
import type { DealRow, OfferRecord } from '../types.ts'

const inr = { format: 'currency', currency: 'INR' } as const

/** One contact pursuing one property through the pipeline. */
const deals = defineResource('deals', [
  fields.text('id', { label: 'ID' }),
  fields.text('reference', { label: 'Deal' }),
  fields.ref('property', () => properties, { label: 'Property', display: 'title' }),
  fields.ref('contact', () => contacts, { label: 'Contact', display: 'name' }),
  fields.ref('agent', () => agents, { label: 'Agent', display: 'name' }),
  fields.enum('stage', dealStage.options, { label: 'Stage', displayVariant: 'badge' }),
  fields.number('agreedPrice', { label: 'Agreed price', ...inr }),
  // The percent format reads a fraction; the rate is stored as a percentage.
  fields.number('commissionRate', { label: 'Commission rate (%)' }),
  fields.number('commissionAmount', { label: 'Commission', ...inr }),
  fields.date('expectedCloseOn', { label: 'Expected close', precision: 'day' }),
  fields.date('closedOn', { label: 'Closed on', precision: 'day' }),
  fields.ref('lostReason', () => lostReasons, {
    label: 'Lost reason',
    display: 'name',
    inputVariant: optionsVia(lostReasonsLookup, { value: 'id', label: 'name' }),
  }),
  fields.text('lostNote', { label: 'Note', inputVariant: 'textarea' }),
  fields.date('stageChangedAt', { label: 'Last moved', displayVariant: 'relative' }),
  fields.date('createdAt', { label: 'Opened', displayVariant: 'relative' }),
])

const offerFields = {
  title: fields.enum('side', offerSide.options, { label: 'From' }),
  description: fields.text('conditions', { label: 'Conditions' }),
  meta: [fields.date('submittedAt', { label: 'Made', displayVariant: 'datetime' })],
  trailing: [
    fields.number('amount', { label: 'Amount', ...inr }),
    fields.enum('status', offerStatus.options, { label: 'Status', displayVariant: 'badge' }),
  ],
}

const partyFields = {
  title: fields.ref('contact', () => contacts, { label: 'Contact', display: 'name' }),
  description: fields.text('phone', { label: 'Phone', format: 'phone' }),
  trailing: fields.enum('role', partyRole.options, { label: 'Role', displayVariant: 'badge' }),
}

/* The timeline rows are service output, not a resource; these fields describe them. */
const timelineFields = {
  marker: fields.enum('kind', timelineEntryKind.options),
  time: fields.date('at', { label: 'When', displayVariant: 'relative' }),
  title: fields.text('title', { label: 'Entry' }),
  description: fields.ref('agent', () => agents, { label: 'By', display: 'name' }),
  body: fields.text('body', { label: 'Details' }),
}

const agentOptions = (await repositories.agents.options()).map((agent) => ({
  value: agent.id,
  label: agent.name,
}))

const listFilters = defineFilters([
  filters.text('search').setLabel('Deal, contact, or property'),
  filters.select('stage', dealStage.options).setCardinality('many').setLabel('Stage'),
  filters.select('agent', agentOptions).setLabel('Agent'),
  filters.toggle('mine').setLabel('Only mine'),
])

const listSorter = defineSorter({
  columns: deals.pick('reference', 'stage', 'agreedPrice', 'expectedCloseOn', 'stageChangedAt'),
})
const listPaginator = definePaginator({ perPage: 25 })

/* Actions */

const openStages = ['inquiry', 'viewing', 'offer', 'negotiation', 'agreement'] as const

const moveDealStage = deals.action(
  'moveStage',
  ['id'],
  // The service refuses a closed stage; the dialog only offers open ones.
  z.object({ stage: z.enum(dealStage.values) })).use(async (ctx) => {
    try {
      await services.deals.moveStage(ctx.agent.id, ctx.paramValues.id, ctx.data.stage)
      return ctx
        .refresh()
        .notify({ text: `Moved to ${dealStage.label(ctx.data.stage)}.`, tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const recordDealOffer = deals.action(
  'recordOffer',
  ['id'],
  z.object({
    side: z.enum(offerSide.values),
    amount: z.number().positive(),
    conditions: z.string().trim().nullish(),
    expiresAt: z.iso.datetime().nullish(),
  })).use(async (ctx) => {
    try {
      await services.deals.recordOffer(ctx.agent.id, ctx.paramValues.id, {
        side: ctx.data.side,
        amount: ctx.data.amount,
        ...(ctx.data.conditions ? { conditions: ctx.data.conditions } : {}),
        ...(ctx.data.expiresAt ? { expiresAt: new Date(ctx.data.expiresAt) } : {}),
      })
      return ctx.refresh().notify({ text: 'Offer recorded.', tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const respondToDealOffer = deals.action(
  'respondToOffer',
  ['id', 'offerId', 'response'],
  z.object({})).use(async (ctx) => {
    const response = ctx.paramValues.response
    if (response !== 'accept' && response !== 'reject' && response !== 'withdraw') {
      return ctx.fail('Unknown response.')
    }
    try {
      await services.deals.respondToOffer(ctx.agent.id, ctx.paramValues.offerId, response)
      return ctx.refresh().notify({ text: `Offer ${response}ed.`, tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const closeDealWon = deals.action(
  'closeWon',
  ['id'],
  z.object({
    agreedPrice: z.number().positive().nullish(),
    closedOn: z.iso.date(),
    commissionRate: z.number().min(0).max(10).nullish(),
  })).use(async (ctx) => {
    try {
      const deal = await services.deals.closeWon(ctx.agent.id, ctx.paramValues.id, {
        ...(ctx.data.agreedPrice ? { agreedPrice: ctx.data.agreedPrice } : {}),
        closedOn: new Date(ctx.data.closedOn),
        ...(ctx.data.commissionRate ? { commissionRate: ctx.data.commissionRate } : {}),
      })
      return ctx.refresh().notify({
        text: `${deal.reference} closed won. Commission ${rupees.format(deal.commissionAmount ?? 0)}.`,
        tone: 'success',
      })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const closeDealLost = deals.action(
  'closeLost',
  ['id'],
  z.object({ lostReason: z.uuid(), lostNote: z.string().trim().nullish() })).use(async (ctx) => {
    try {
      await services.deals.closeLost(ctx.agent.id, ctx.paramValues.id, {
        lostReasonId: ctx.data.lostReason,
        ...(ctx.data.lostNote ? { note: ctx.data.lostNote } : {}),
      })
      return ctx.refresh().notify({ text: 'Deal closed as lost.', tone: 'neutral' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

/* Views */

export const dealList = deals.view(
  'list',
  { filters: listFilters, sorter: listSorter, paginator: listPaginator }).use(async (ctx, view) => {
    view.setTitle('Deals').setDescription('Every deal in the pipeline, most recently moved first.')

    const { filters: applied, sorter, paginator } = ctx.parse(view)
    const { rows, total } = await repositories.deals.list({
      where: {
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(applied.stage === undefined ? {} : { stage: applied.stage }),
        ...(applied.mine ? { agentId: ctx.agent.id } : {}),
        ...(applied.agent === undefined || applied.mine ? {} : { agentId: applied.agent }),
      },
      sort: sorter,
      ...paginator,
    })

    return blocks
      .panel([
        blocks
          .table(rows)
          .setFields(
            deals.pick(
              'reference',
              'property',
              'contact',
              'stage',
              'agreedPrice',
              'expectedCloseOn',
              'agent',
              'stageChangedAt'
            )
          )
          .setSorter(view.state.sorter)
          .setPaginator(view.state.paginator, { total })
          .onRowClick(
            linkTo(
              () => dealDetail,
              (row) => [row.id]
            )
          ),
      ])
      .setTitle('Pipeline', { icon: 'workflows' })
      .setDescription(`${total} deals`)
      .setFilters(view.state.filters)
  })

/** The action bar of one deal. Closed deals offer nothing. */
function dealActions(deal: DealRow) {
  const open = (openStages as readonly string[]).includes(deal.stage)
  const today = new Date().toISOString().slice(0, 10)

  return [
    submitTo(recordDealOffer, [deal.id], { text: 'Record offer', skip: !open })
      .setDialog({
        title: 'Record an offer',
        description: 'A counter from the other side supersedes the open offer.',
        submitLabel: 'Record offer',
      })
      .setFields([
        fields.enum('side', offerSide.options, { label: 'From' }),
        fields.number('amount', { label: 'Amount' }),
        fields.date('expiresAt', { label: 'Valid until' }),
        fields.text('conditions', { label: 'Conditions', inputVariant: 'textarea' }),
      ])
      .withInitialData({ side: 'buyer', amount: deal.property.price }),
    submitTo(moveDealStage, [deal.id], { text: 'Move stage', skip: !open })
      .setDialog({ title: 'Move the deal', submitLabel: 'Move' })
      .setFields([
        fields.enum(
          'stage',
          dealStage.options.filter((option) =>
            (openStages as readonly string[]).includes(option.value)
          ),
          { label: 'Stage' }
        ),
      ])
      .withInitialData({ stage: deal.stage }),
    submitTo(closeDealWon, [deal.id], { text: 'Close won', skip: !open })
      .setDialog({
        title: `Close ${deal.reference} as won`,
        description:
          'The property is marked sold or let, the commission is computed, and the other open deals on it close as lost.',
        submitLabel: 'Close won',
      })
      .setFields([
        fields.number('agreedPrice', {
          label: 'Agreed price',
          description: 'Blank uses the accepted offer.',
        }),
        fields.date('closedOn', { label: 'Closed on', precision: 'day' }),
        fields.number('commissionRate', {
          label: 'Commission rate (%)',
          description: 'For a sale. A rent deal earns one month of rent.',
        }),
      ])
      .withInitialData({
        agreedPrice: deal.agreedPrice,
        closedOn: today,
        commissionRate: deal.commissionRate,
      }),
    submitTo(closeDealLost, [deal.id], { text: 'Close lost', skip: !open })
      .setDialog({ title: `Close ${deal.reference} as lost`, submitLabel: 'Close lost' })
      .setFields([deals.get('lostReason'), deals.get('lostNote')]),
  ]
}

/** The row actions of one offer: respond while it is open. */
function offerActions(dealId: string) {
  const isOpen = (row: OfferRecord) => row.status === 'submitted' || row.status === 'countered'

  return [
    submitTo(
      respondToDealOffer,
      (row: OfferRecord) => [dealId, row.id, 'accept'],
      (row) => ({ text: 'Accept', skip: !isOpen(row) })
    ).setDialog((row) => ({
      title: `Accept the ${offerSide.label(row.side).toLowerCase()} offer of ${rupees.format(row.amount)}?`,
      description: 'The other open offers are rejected and the property goes under offer.',
      submitLabel: 'Accept offer',
    })),
    submitTo(
      respondToDealOffer,
      (row: OfferRecord) => [dealId, row.id, 'reject'],
      (row) => ({ text: 'Reject', skip: !isOpen(row) })
    ).setDialog((row) => ({
      title: `Reject the offer of ${rupees.format(row.amount)}?`,
      submitLabel: 'Reject offer',
    })),
    submitTo(
      respondToDealOffer,
      (row: OfferRecord) => [dealId, row.id, 'withdraw'],
      (row) => ({ text: 'Withdraw', skip: !isOpen(row) })
    ),
  ]
}

// The type is written out because the list, the detail, and the lead
// resource reference one another ([[0121]]).
export const dealDetail: ViewDefinition<'deals', 'detail', readonly ['id']> = deals.view(
  'detail',
  ['id']).use(async (ctx, view) => {
    const deal = await repositories.deals.find(ctx.paramValues.id)
    if (deal === null) {
      view.setTitle('Deal not found')
      return blocks.callout(`No deal with id ${ctx.paramValues.id}.`).setTone('warning')
    }

    view
      .setTitle(`${deal.reference} · ${deal.property.title}`)
      .setDescription(
        `${dealStage.label(deal.stage)} · ${deal.contact.name} · listed at ${rupees.format(deal.property.price)}`
      )

    const entries = await services.timeline.forSubject({ dealId: deal.id }, 30)
    const closed = deal.stage === 'closed_won' || deal.stage === 'closed_lost'

    return blocks
      .section()
      .setContent([
        blocks
          .panel([
            blocks
              .datalist(deal)
              .setFields([
                ...deals.pick('reference', 'property', 'contact', 'agent', 'stage'),
                ...deals.pick('agreedPrice', 'commissionRate', 'commissionAmount'),
                ...(closed ? deals.pick('closedOn') : deals.pick('expectedCloseOn')),
                ...(deal.stage === 'closed_lost' ? deals.pick('lostReason', 'lostNote') : []),
                ...deals.pick('stageChangedAt', 'createdAt'),
              ]),
          ])
          .setTitle('Deal', { icon: 'workflows' })
          .setActions([
            visitTo(viewingScheduleFor, [deal.propertyId, deal.contactId], {
              text: 'Schedule viewing',
              mode: 'drawer',
              skip: closed,
            }),
            ...dealActions(deal),
          ]),

        blocks
          .panel([blocks.timeline(entries).setFields(timelineFields)])
          .setTitle('Timeline', { icon: 'activity' })
          .setDescription(`${entries.length} entries`),
      ])
      .setAside([
        blocks
          .panel([
            blocks
              .list(deal.parties.map((party) => ({ ...party, phone: party.contact.phone })))
              .setFields(partyFields)
              .setDensity('compact'),
          ])
          .setTitle('Parties', { icon: 'customers' }),

        blocks
          .panel([
            blocks
              .list(deal.offers)
              .setFields(offerFields)
              .setRowActions(closed ? [] : offerActions(deal.id)),
          ])
          .setTitle('Offers', { icon: 'payments' })
          .setDescription(
            deal.offers.length === 0
              ? 'No offer yet.'
              : `${deal.offers.length} offers, newest first.`
          ),
      ])
  })

export default deals
