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
  lookupVia,
  optionsVia,
  submitTo,
  visitTo,
  type FormBuilder,
  type ViewDefinition,
} from '@backlit/sdk'

import areas, { areasLookup } from './areas.ts'
import agents, { agentsLookup } from './agents.ts'
import { services, repositories } from '../container.ts'
import { rupees, rejectWith, dateRangeOf } from './support.ts'
import properties, { propertiesLookup } from './properties.ts'
import { dealDetail } from './deals.ts'
import { viewingScheduleFor } from './viewings.ts'
import contacts, { contactCreate, contactsLookup } from './contacts.ts'
import {
  leadIntent,
  leadSource,
  leadStatus,
  propertyType,
  timelineEntryKind,
} from '../enums/main.ts'
import type { LeadRow } from '../types.ts'

/** An inquiry: who wants what, and where it stands. */
const leads = defineResource('leads', [
  fields.text('id', { label: 'ID' }),
  fields.ref('contact', () => contacts, {
    label: 'Contact',
    display: 'name',
    inputVariant: lookupVia(contactsLookup, { value: 'id', label: 'name' }),
  }),
  fields.enum('intent', leadIntent.options, { label: 'Intent', displayVariant: 'badge' }),
  fields.enum('status', leadStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.enum('source', leadSource.options, { label: 'Source' }),
  fields.ref('assignedAgent', () => agents, {
    label: 'Agent',
    display: 'name',
    inputVariant: optionsVia(agentsLookup, { value: 'id', label: 'name' }),
  }),
  fields.enum('propertyType', propertyType.options, { label: 'Property type' }),
  fields.number('bedroomsMin', { label: 'Bedrooms', format: 'integer' }),
  fields.number('budgetMin', {
    label: 'Budget from',
    format: 'currency',
    currency: 'INR',
  }),
  fields.number('budgetMax', {
    label: 'Budget to',
    format: 'currency',
    currency: 'INR',
  }),
  fields.ref('preferredAreas', () => areas, {
    label: 'Preferred areas',
    display: 'name',
    cardinality: 'many',
    inputVariant: optionsVia(areasLookup, { value: 'id', label: 'name' }),
  }),
  fields.ref('property', () => properties, {
    label: 'Listing',
    display: 'title',
    description: 'The listing the inquiry came in on, or the one to sell or let.',
    inputVariant: lookupVia(propertiesLookup, { value: 'id', label: 'title' }),
  }),
  fields.text('message', { label: 'Message', inputVariant: 'textarea' }),
  fields.text('unqualifiedReason', { label: 'Reason' }),
  fields.date('createdAt', { label: 'Created', displayVariant: 'relative' }),
])

/* The agents once, for the select filter: a lookup-backed filter does not exist yet. */
const agentOptions = (await repositories.agents.options()).map((agent) => ({
  value: agent.id,
  label: agent.name,
}))

const listFilters = defineFilters([
  filters.text('search').setLabel('Contact or phone'),
  filters.select('status', leadStatus.options).setCardinality('many').setLabel('Status'),
  filters.select('intent', leadIntent.options).setCardinality('many').setLabel('Intent'),
  filters.select('source', leadSource.options).setCardinality('many').setLabel('Source'),
  filters.select('agent', agentOptions).setLabel('Agent'),
  filters.toggle('mine').setLabel('Only mine'),
  filters.toggle('unassigned').setLabel('Unassigned'),
  filters.dateRange('created').setLabel('Created'),
])

const listSorter = defineSorter({
  columns: leads.pick('createdAt', 'status', 'intent', 'budgetMax', 'contact'),
})
const listPaginator = definePaginator({ perPage: 25 })

/* Actions */

const requirement = z.object({
  contact: z.uuid(),
  intent: z.enum(leadIntent.values),
  source: z.enum(leadSource.values),
  assignedAgent: z.uuid().nullish(),
  propertyType: z.enum(propertyType.values).nullish(),
  bedroomsMin: z.number().int().min(1).max(10).nullish(),
  budgetMin: z.number().min(0).nullish(),
  budgetMax: z.number().min(0).nullish(),
  preferredAreas: z.array(z.uuid()).default([]),
  property: z.uuid().nullish(),
  message: z.string().trim().nullish(),
})

/** The requirement columns the two forms write, keyed as the repository wants them. */
function toLeadValues(data: z.output<typeof requirement>) {
  return {
    contactId: data.contact,
    intent: data.intent,
    source: data.source,
    assignedAgentId: data.assignedAgent ?? null,
    propertyType: data.propertyType ?? null,
    bedroomsMin: data.bedroomsMin ?? null,
    budgetMin: data.budgetMin ?? null,
    budgetMax: data.budgetMax ?? null,
    propertyId: data.property ?? null,
    message: data.message ?? null,
  }
}

const createLead = leads.action('create', requirement).use(async (ctx) => {
  try {
    const lead = await services.leads.create(
      ctx.agent.id,
      toLeadValues(ctx.data),
      ctx.data.preferredAreas
    )
    return ctx.mode === 'page'
      ? ctx.redirectTo(leadDetail, [lead.id]).notify({ text: 'Lead added.', tone: 'success' })
      : ctx.notify({ text: 'Lead added.', tone: 'success' })
  } catch (error) {
    rejectWith(ctx, error)
  }
})

const updateLead = leads.action('update', ['id'], requirement).use(async (ctx) => {
  try {
    await services.leads.update(
      ctx.agent.id,
      ctx.paramValues.id,
      toLeadValues(ctx.data),
      ctx.data.preferredAreas
    )
    return ctx
      .redirectTo(leadDetail, [ctx.paramValues.id])
      .notify({ text: 'Requirement saved.', tone: 'success' })
  } catch (error) {
    rejectWith(ctx, error)
  }
})

const assignLead = leads.action(
  'assign',
  ['id'],
  z.object({ assignedAgent: z.uuid() })).use(async (ctx) => {
    try {
      await services.leads.assign(ctx.agent.id, ctx.paramValues.id, ctx.data.assignedAgent)
      return ctx.refresh().notify({ text: 'Lead assigned.', tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const qualifyLead = leads.action('qualify', ['id'], z.object({})).use(async (ctx) => {
  try {
    await services.leads.qualify(ctx.agent.id, ctx.paramValues.id)
    return ctx.refresh().notify({ text: 'Lead qualified.', tone: 'success' })
  } catch (error) {
    rejectWith(ctx, error)
  }
})

const disqualifyLead = leads.action(
  'disqualify',
  ['id'],
  z.object({ unqualifiedReason: z.string().trim().min(3) })).use(async (ctx) => {
    try {
      await services.leads.disqualify(ctx.agent.id, ctx.paramValues.id, ctx.data.unqualifiedReason)
      return ctx.refresh().notify({ text: 'Lead marked unqualified.', tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const logLeadCall = leads.action(
  'logCall',
  ['id'],
  z.object({
    summary: z.string().trim().min(3),
    outcome: z.enum(['answered', 'no_answer', 'busy']),
  })).use(async (ctx) => {
    const outcomes = { answered: 'Answered', no_answer: 'No answer', busy: 'Busy, call later' }
    try {
      await services.leads.logCall(
        ctx.agent.id,
        ctx.paramValues.id,
        ctx.data.summary,
        outcomes[ctx.data.outcome]
      )
      return ctx.refresh().notify({ text: 'Call logged.', tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const convertLead = leads.action('convert', ['id', 'propertyId'], z.object({})).use(async (ctx) => {
  try {
    const deal = await services.leads.convert(
      ctx.agent.id,
      ctx.paramValues.id,
      ctx.paramValues.propertyId
    )
    return ctx
      .redirectTo(dealDetail, [deal.id])
      .notify({ text: `Deal ${deal.reference} opened.`, tone: 'success' })
  } catch (error) {
    rejectWith(ctx, error)
  }
})

/* Forms */

const callOutcome = fields.enum(
  'outcome',
  [
    { value: 'answered', label: 'Answered' },
    { value: 'no_answer', label: 'No answer' },
    { value: 'busy', label: 'Busy, call later' },
  ],
  { label: 'Outcome', inputVariant: 'radio' }
)

const reasonField = fields.text('unqualifiedReason', {
  label: 'Reason',
  inputVariant: 'textarea',
})

/** The requirement form both create and edit draw. */
function requirementPanels(formBuilder: FormBuilder<z.input<typeof requirement>>) {
  const seeking = formBuilder.when('intent').isOneOf(['buy', 'rent'])
  const offering = formBuilder.when('intent').isOneOf(['sell', 'let'])

  return [
    blocks
      .panel([
        formBuilder
          .fields(
            leads.get('contact').configure({
              inputVariant: lookupVia(contactsLookup, {
                value: 'id',
                label: 'name',
                create: visitTo(contactCreate, [], { text: 'New contact', mode: 'drawer' }),
              }),
            }),
            leads.get('source'),
            leads.get('intent').configure({ inputVariant: 'radio' }),
            leads.get('assignedAgent'),
            leads.get('message')
          )
          .peers(['contact', 'source'], ['intent', 'assignedAgent']),
      ])
      .setTitle('Inquiry', { icon: 'customers' }),

    blocks
      .panel([
        formBuilder
          .fields(
            leads.get('propertyType'),
            leads.get('bedroomsMin'),
            leads.get('budgetMin'),
            leads.get('budgetMax'),
            leads.get('preferredAreas')
          )
          .peers(['propertyType', 'bedroomsMin'], ['budgetMin', 'budgetMax']),
      ])
      .setTitle('Requirement', { icon: 'products' })
      .setDescription('What the contact is looking for.')
      .revealWhen(seeking),

    blocks
      .panel([formBuilder.fields(leads.get('property'))])
      .setTitle('Their property', { icon: 'products' })
      .setDescription('The listing the contact wants to sell or let.')
      .revealWhen(offering),
  ]
}

/* Views */

export const leadCreate = leads.view('create').use((ctx, view) => {
  view.setTitle('New lead').setDescription('Record an inquiry.')

  const formBuilder = blocks.form(createLead)
  return formBuilder
    .setContent(requirementPanels(formBuilder))
    .withInitialData({
      intent: 'buy',
      source: 'phone',
      assignedAgent: { id: ctx.agent.id, name: ctx.agent.name },
      preferredAreas: [],
    })
    .setSubmitAction({ label: 'Add lead' })
})

export const leadEdit = leads.view('edit', ['id']).use(async (ctx, view) => {
  const lead = await repositories.leads.find(ctx.paramValues.id)
  if (lead === null) {
    view.setTitle('Lead not found')
    return blocks.callout(`No lead with id ${ctx.paramValues.id}.`).setTone('warning')
  }

  view.setTitle(`Edit ${lead.contact.name}`).setDescription('Change the requirement.')

  const formBuilder = blocks.form(updateLead)
  return formBuilder
    .setContent(requirementPanels(formBuilder))
    .withInitialData({
      contact: lead.contact,
      intent: lead.intent,
      source: lead.source,
      assignedAgent: lead.assignedAgent,
      propertyType: lead.propertyType,
      bedroomsMin: lead.bedroomsMin,
      budgetMin: lead.budgetMin,
      budgetMax: lead.budgetMax,
      preferredAreas: lead.preferredAreas,
      property: lead.property,
      message: lead.message,
    })
    .setSubmitAction({ label: 'Save requirement' })
})

const openStatuses = ['new', 'contacted', 'qualified'] as const

/** The row actions a lead offers in the list and on its detail. */
function leadActions(lead: Pick<LeadRow, 'id' | 'status'>) {
  const open = (openStatuses as readonly string[]).includes(lead.status)

  return [
    submitTo(logLeadCall, [lead.id], { text: 'Log call', skip: !open })
      .setDialog({ title: 'Log a call', submitLabel: 'Save call' })
      .setFields([
        fields.text('summary', { label: 'What was discussed', inputVariant: 'textarea' }),
        callOutcome,
      ])
      .withInitialData({ outcome: 'answered' }),
    submitTo(assignLead, [lead.id], { text: 'Assign', skip: !open })
      .setDialog({ title: 'Assign this lead', submitLabel: 'Assign' })
      .setFields([leads.get('assignedAgent')]),
    submitTo(qualifyLead, [lead.id], {
      text: 'Qualify',
      skip: lead.status !== 'new' && lead.status !== 'contacted',
    }),
    submitTo(disqualifyLead, [lead.id], { text: 'Disqualify', skip: !open })
      .setDialog({
        title: 'Mark as unqualified',
        description: 'The lead stays on file with the reason.',
        submitLabel: 'Mark unqualified',
      })
      .setFields([reasonField]),
  ]
}

export const leadList = leads.view(
  'list',
  { filters: listFilters, sorter: listSorter, paginator: listPaginator }).use(async (ctx, view) => {
    view.setTitle('Leads').setDescription('Every inquiry, newest first.')

    const { filters: applied, sorter, paginator } = ctx.parse(view)
    const created = dateRangeOf(applied.created)
    const { rows, total } = await repositories.leads.list({
      where: {
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(applied.status === undefined ? {} : { status: applied.status }),
        ...(applied.intent === undefined ? {} : { intent: applied.intent }),
        ...(applied.source === undefined ? {} : { source: applied.source }),
        ...(applied.mine ? { assignedAgentId: ctx.agent.id } : {}),
        ...(applied.agent === undefined || applied.mine ? {} : { assignedAgentId: applied.agent }),
        ...(applied.unassigned ? { unassigned: true } : {}),
        ...(created.from === undefined ? {} : { createdFrom: created.from }),
        ...(created.to === undefined ? {} : { createdTo: created.to }),
      },
      sort: sorter,
      ...paginator,
    })

    return blocks
      .panel([
        blocks
          .table(rows)
          .setFields(
            leads.pick(
              'contact',
              'intent',
              'status',
              'source',
              'budgetMax',
              'assignedAgent',
              'createdAt'
            )
          )
          .setSorter(view.state.sorter)
          .setPaginator(view.state.paginator, { total })
          .onRowClick(
            linkTo(
              () => leadDetail,
              (row) => [row.id]
            )
          )
          .setRowActions([
            visitTo(leadEdit, (row: LeadRow) => [row.id], { text: 'Edit' }),
            ...leadActionsForRow(),
          ]),
      ])
      .setTitle('Inquiries', { icon: 'customers' })
      .setDescription(`${total} leads`)
      .setActions([visitTo(leadCreate, [], { text: 'New lead', mode: 'drawer' })])
      .setFilters(view.state.filters)
  })

/** The same actions as `leadActions`, reading the row instead of one lead. */
function leadActionsForRow() {
  const open = (row: LeadRow) => (openStatuses as readonly string[]).includes(row.status)

  return [
    submitTo(
      logLeadCall,
      (row: LeadRow) => [row.id],
      (row) => ({ text: 'Log call', skip: !open(row) })
    )
      .setDialog((row) => ({
        title: `Log a call with ${row.contact.name}`,
        submitLabel: 'Save call',
      }))
      .setFields([
        fields.text('summary', { label: 'What was discussed', inputVariant: 'textarea' }),
        callOutcome,
      ])
      .withInitialData({ outcome: 'answered' }),
    submitTo(
      assignLead,
      (row: LeadRow) => [row.id],
      (row) => ({ text: 'Assign', skip: !open(row) })
    )
      .setDialog((row) => ({ title: `Assign ${row.contact.name}`, submitLabel: 'Assign' }))
      .setFields([leads.get('assignedAgent')]),
    submitTo(
      qualifyLead,
      (row: LeadRow) => [row.id],
      (row) => ({ text: 'Qualify', skip: row.status !== 'new' && row.status !== 'contacted' })
    ),
    submitTo(
      disqualifyLead,
      (row: LeadRow) => [row.id],
      (row) => ({ text: 'Disqualify', skip: !open(row) })
    )
      .setDialog({
        title: 'Mark as unqualified',
        description: 'The lead stays on file with the reason.',
        submitLabel: 'Mark unqualified',
      })
      .setFields([reasonField]),
  ]
}

/* The timeline rows are service output, not a resource; these fields describe them. */
const timelineFields = {
  marker: fields.enum('kind', timelineEntryKind.options),
  time: fields.date('at', { label: 'When', displayVariant: 'relative' }),
  title: fields.text('title', { label: 'Entry' }),
  description: fields.ref('agent', () => agents, { label: 'By', display: 'name' }),
  body: fields.text('body', { label: 'Details' }),
}

// The type is written out because the views and actions reference one
// another in a cycle ([[0121]]).
export const leadDetail: ViewDefinition<'leads', 'detail', readonly ['id']> = leads.view(
  'detail',
  ['id']).use(async (ctx, view) => {
    const lead = await repositories.leads.find(ctx.paramValues.id)
    if (lead === null) {
      view.setTitle('Lead not found')
      return blocks.callout(`No lead with id ${ctx.paramValues.id}.`).setTone('warning')
    }

    const seeking = lead.intent === 'buy' || lead.intent === 'rent'
    const budget =
      lead.budgetMin === null && lead.budgetMax === null
        ? 'no budget yet'
        : `${rupees.format(lead.budgetMin ?? 0)} to ${rupees.format(lead.budgetMax ?? 0)}`
    view
      .setTitle(lead.contact.name)
      .setDescription(
        `${leadIntent.label(lead.intent)} · ${leadStatus.label(lead.status)} · ${budget}`
      )

    const matches = seeking
      ? await services.matching.propertiesForLead(lead.id, { page: 1, perPage: 10 })
      : { rows: [], total: 0 }
    const entries = await services.timeline.forSubject({ leadId: lead.id }, 30)

    return blocks
      .section()
      .setContent([
        blocks
          .panel([
            blocks
              .datalist(lead)
              .setFields([
                ...leads.pick(
                  'contact',
                  'intent',
                  'status',
                  'source',
                  'assignedAgent',
                  'createdAt'
                ),
                ...(seeking
                  ? leads.pick(
                      'propertyType',
                      'bedroomsMin',
                      'budgetMin',
                      'budgetMax',
                      'preferredAreas'
                    )
                  : leads.pick('property')),
                ...leads.pick('message'),
                ...(lead.status === 'unqualified' ? leads.pick('unqualifiedReason') : []),
              ]),
          ])
          .setTitle('Requirement', { icon: 'customers' })
          .setActions([visitTo(leadEdit, [lead.id], { text: 'Edit' }), ...leadActions(lead)]),

        ...(seeking
          ? [
              blocks
                .panel([
                  blocks
                    .list(matches.rows)
                    .setFields({
                      title: properties.get('title'),
                      description: [properties.get('area'), properties.get('bedrooms')],
                      meta: [properties.get('listingAgent'), properties.get('reference')],
                      trailing: properties.get('price'),
                    })
                    .setRowActions([
                      submitTo(convertLead, (row: { id: string }) => [lead.id, row.id], {
                        text: 'Open a deal',
                        skip: lead.status === 'converted',
                      }).setDialog((row: { reference: string; title: string }) => ({
                        title: `Open a deal on ${row.reference}?`,
                        description: `${lead.contact.name} will be the ${lead.intent === 'buy' ? 'buyer' : 'tenant'} of ${row.title}.`,
                        submitLabel: 'Open deal',
                      })),
                      visitTo(
                        viewingScheduleFor,
                        (row: { id: string }) => [row.id, lead.contactId],
                        {
                          text: 'Schedule viewing',
                          mode: 'drawer',
                        }
                      ),
                    ]),
                ])
                .setTitle('Matching listings', { icon: 'products' })
                .setDescription(
                  matches.total === 0
                    ? 'No active listing fits this requirement yet.'
                    : `${matches.total} active listings fit the requirement.`
                ),
            ]
          : []),
      ])
      .setAside([
        blocks
          .panel([blocks.timeline(entries).setFields(timelineFields)])
          .setTitle('Timeline', { icon: 'activity' })
          .setDescription(`${entries.length} entries`),
      ])
  })

export default leads
