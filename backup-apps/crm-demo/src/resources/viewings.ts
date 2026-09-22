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
  type RequestContext,
  type ViewDefinition,
} from '@backlit/sdk'
import type { ParamNames } from '@backlit/sdk/types'

import deals from './deals.ts'
import agents, { agentsLookup } from './agents.ts'
import { services, repositories } from '../container.ts'
import { rejectWith, dateRangeOf } from './support.ts'
import contacts, { contactsLookup } from './contacts.ts'
import properties, { propertiesLookup } from './properties.ts'
import { viewingStatus, interestLevel } from '../enums/main.ts'
import type { ViewingRow } from '../types.ts'

/** An appointment where an agent shows a property to a contact. */
const viewings = defineResource('viewings', [
  fields.text('id', { label: 'ID' }),
  fields.ref('property', () => properties, {
    label: 'Property',
    display: 'title',
    inputVariant: lookupVia(propertiesLookup, { value: 'id', label: 'title' }),
  }),
  fields.ref('contact', () => contacts, {
    label: 'Contact',
    display: 'name',
    inputVariant: lookupVia(contactsLookup, { value: 'id', label: 'name' }),
  }),
  fields.ref('agent', () => agents, {
    label: 'Agent',
    display: 'name',
    inputVariant: optionsVia(agentsLookup, { value: 'id', label: 'name' }),
  }),
  fields.ref('deal', () => deals, { label: 'Deal', display: 'reference' }),
  fields.date('scheduledAt', { label: 'When', displayVariant: 'datetime', minuteStep: 15 }),
  fields.number('durationMinutes', { label: 'Minutes', format: 'integer' }),
  fields.enum('status', viewingStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.enum('interestLevel', interestLevel.options, {
    label: 'Interest',
    displayVariant: 'badge',
  }),
  fields.text('feedback', { label: 'Feedback', inputVariant: 'textarea' }),
  fields.text('cancelReason', { label: 'Cancel reason', inputVariant: 'textarea' }),
])

const agentOptions = (await repositories.agents.options()).map((agent) => ({
  value: agent.id,
  label: agent.name,
}))

const listFilters = defineFilters([
  filters.text('search').setLabel('Property or contact'),
  filters.select('status', viewingStatus.options).setCardinality('many').setLabel('Status'),
  filters.select('agent', agentOptions).setLabel('Agent'),
  filters.toggle('mine').setLabel('Only mine'),
  filters.dateRange('scheduled').setLabel('Scheduled'),
])

const listSorter = defineSorter({ columns: viewings.pick('scheduledAt', 'status') })
const listPaginator = definePaginator({ perPage: 25 })

/* Actions */

const isoTime = z.iso.datetime()

const scheduleInput = z.object({
  property: z.uuid(),
  contact: z.uuid(),
  agent: z.uuid(),
  scheduledAt: isoTime,
  durationMinutes: z.number().int().min(15).max(240),
})

/** Books the viewing the form describes. Both schedule actions run this. */
async function schedule(ctx: RequestContext<'action', ParamNames, z.output<typeof scheduleInput>>) {
  try {
    const viewing = await services.viewings.schedule(ctx.agent.id, {
      propertyId: ctx.data.property,
      contactId: ctx.data.contact,
      agentId: ctx.data.agent,
      scheduledAt: new Date(ctx.data.scheduledAt),
      durationMinutes: ctx.data.durationMinutes,
    })
    const saved = { text: 'Viewing scheduled.', tone: 'success' } as const
    return ctx.mode === 'page'
      ? ctx.redirectTo(viewingDetail, [viewing.id]).notify(saved)
      : ctx.notify(saved)
  } catch (error) {
    rejectWith(ctx, error)
  }
}

const scheduleViewing = viewings.action('schedule', scheduleInput, schedule)

/*
 * A form posts to its action with the view's args ([[0094]]), so the
 * prefilled view needs an action that declares the same two params. The
 * payload still carries the picks; the params only complete the address.
 */
const scheduleViewingFor = viewings.action(
  'scheduleFor',
  ['propertyId', 'contactId'],
  scheduleInput,
  schedule
)

const completeViewing = viewings.action(
  'complete',
  ['id'],
  z.object({
    interestLevel: z.enum(interestLevel.values),
    feedback: z.string().trim().nullish(),
  })).use(async (ctx) => {
    try {
      await services.viewings.complete(ctx.agent.id, ctx.paramValues.id, {
        interestLevel: ctx.data.interestLevel,
        ...(ctx.data.feedback ? { feedback: ctx.data.feedback } : {}),
      })
      return ctx.refresh().notify({ text: 'Viewing completed.', tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const cancelViewing = viewings.action(
  'cancel',
  ['id'],
  z.object({ cancelReason: z.string().trim().min(3) })).use(async (ctx) => {
    try {
      await services.viewings.cancel(ctx.agent.id, ctx.paramValues.id, ctx.data.cancelReason)
      return ctx.refresh().notify({ text: 'Viewing cancelled.', tone: 'neutral' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

const markNoShow = viewings.action('noShow', ['id'], z.object({})).use(async (ctx) => {
  try {
    await services.viewings.noShow(ctx.agent.id, ctx.paramValues.id)
    return ctx.refresh().notify({ text: 'Marked as no show.', tone: 'neutral' })
  } catch (error) {
    rejectWith(ctx, error)
  }
})

const rescheduleViewing = viewings.action(
  'reschedule',
  ['id'],
  z.object({ scheduledAt: isoTime, durationMinutes: z.number().int().min(15).max(240) })).use(async (ctx) => {
    try {
      await services.viewings.reschedule(
        ctx.agent.id,
        ctx.paramValues.id,
        new Date(ctx.data.scheduledAt),
        ctx.data.durationMinutes
      )
      return ctx.refresh().notify({ text: 'Viewing moved.', tone: 'success' })
    } catch (error) {
      rejectWith(ctx, error)
    }
  })

/** The row actions of a viewing. Only a scheduled one can change. */
export function viewingActions() {
  const scheduled = (row: ViewingRow) => row.status === 'scheduled'

  return [
    submitTo(
      completeViewing,
      (row: ViewingRow) => [row.id],
      (row) => ({ text: 'Complete', skip: !scheduled(row) })
    )
      .setDialog((row) => ({
        title: `How did ${row.contact.name} find ${row.property.reference}?`,
        submitLabel: 'Save feedback',
      }))
      .setFields([viewings.get('interestLevel'), viewings.get('feedback')])
      .withInitialData({ interestLevel: 'medium' }),
    submitTo(
      rescheduleViewing,
      (row: ViewingRow) => [row.id],
      (row) => ({ text: 'Reschedule', skip: !scheduled(row) })
    )
      .setDialog({ title: 'Move the viewing', submitLabel: 'Move' })
      .setFields([viewings.get('scheduledAt'), viewings.get('durationMinutes')]),
    submitTo(
      markNoShow,
      (row: ViewingRow) => [row.id],
      (row) => ({ text: 'No show', skip: !scheduled(row) })
    ).setDialog((row) => ({
      title: `${row.contact.name} did not come?`,
      submitLabel: 'Mark no show',
    })),
    submitTo(
      cancelViewing,
      (row: ViewingRow) => [row.id],
      (row) => ({ text: 'Cancel', skip: !scheduled(row) })
    )
      .setDialog({ title: 'Cancel the viewing', submitLabel: 'Cancel viewing' })
      .setFields([viewings.get('cancelReason')]),
  ]
}

/* Forms */

function schedulePanel(formBuilder: FormBuilder<z.input<typeof scheduleInput>>) {
  return blocks
    .panel([
      formBuilder
        .fields(
          viewings.get('property'),
          viewings.get('contact'),
          viewings.get('agent'),
          viewings.get('scheduledAt'),
          viewings.get('durationMinutes')
        )
        .peers(['property', 'contact'], ['agent', 'scheduledAt', 'durationMinutes']),
    ])
    .setTitle('Appointment', { icon: 'bookings' })
}

/** The next round hour tomorrow at 11, as the default slot. */
function defaultSlot() {
  const slot = new Date()
  slot.setDate(slot.getDate() + 1)
  slot.setHours(11, 0, 0, 0)
  return slot.toISOString()
}

/* Views */

export const viewingCreate = viewings.view('create').use((ctx, view) => {
  view.setTitle('Schedule a viewing').setDescription('Book a slot with the contact.')

  const formBuilder = blocks.form(scheduleViewing)
  return formBuilder
    .setContent([schedulePanel(formBuilder)])
    .withInitialData({
      agent: { id: ctx.agent.id, name: ctx.agent.name },
      scheduledAt: defaultSlot(),
      durationMinutes: 45,
    })
    .setSubmitAction({ label: 'Schedule' })
})

/** The same form with the property and the contact filled in, opened from a listing or a deal. */
export const viewingScheduleFor = viewings.view(
  'scheduleFor',
  ['propertyId', 'contactId']).use(async (ctx, view) => {
    const property = await repositories.properties.find(ctx.paramValues.propertyId)
    const contact = await repositories.contacts.find(ctx.paramValues.contactId)
    if (property === null || contact === null) {
      view.setTitle('Not found')
      return blocks.callout('The property or the contact does not exist.').setTone('warning')
    }

    view
      .setTitle(`Show ${property.reference} to ${contact.fullName}`)
      .setDescription(property.title)

    const formBuilder = blocks.form(scheduleViewingFor)
    return formBuilder
      .setContent([schedulePanel(formBuilder)])
      .withInitialData({
        property: { id: property.id, title: property.title },
        contact: { id: contact.id, name: contact.fullName },
        agent: { id: property.listingAgent.id, name: property.listingAgent.name },
        scheduledAt: defaultSlot(),
        durationMinutes: 45,
      })
      .setSubmitAction({ label: 'Schedule' })
  })

export const viewingList = viewings.view(
  'list',
  { filters: listFilters, sorter: listSorter, paginator: listPaginator }).use(async (ctx, view) => {
    view.setTitle('Viewings').setDescription('Appointments, soonest first.')

    const { filters: applied, sorter, paginator } = ctx.parse(view)
    const scheduled = dateRangeOf(applied.scheduled)
    const { rows, total } = await repositories.viewings.list({
      where: {
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(applied.status === undefined ? {} : { status: applied.status }),
        ...(applied.mine ? { agentId: ctx.agent.id } : {}),
        ...(applied.agent === undefined || applied.mine ? {} : { agentId: applied.agent }),
        ...(scheduled.from === undefined ? {} : { from: scheduled.from }),
        ...(scheduled.to === undefined ? {} : { to: scheduled.to }),
      },
      sort: sorter,
      ...paginator,
    })

    return blocks
      .panel([
        blocks
          .list(rows)
          .setFields({
            leading: [
              viewings.get('scheduledAt').configure({ displayVariant: 'date' }),
              viewings.get('scheduledAt').configure({ displayVariant: 'time' }),
            ],
            title: [viewings.get('property'), viewings.get('contact')],
            description: [viewings.get('agent'), viewings.get('interestLevel')],
            trailing: viewings.get('status'),
          })
          .setPaginator(view.state.paginator, { total })
          .onRowClick(
            linkTo(
              () => viewingDetail,
              (row) => [row.id]
            )
          )
          .setRowActions(viewingActions()),
      ])
      .setTitle('Appointments', { icon: 'bookings' })
      .setDescription(`${total} viewings`)
      .setActions([visitTo(viewingCreate, [], { text: 'Schedule viewing', mode: 'drawer' })])
      .setFilters(view.state.filters)
  })

export const viewingDetail: ViewDefinition<'viewings', 'detail', readonly ['id']> = viewings.view(
  'detail',
  ['id']).use(async (ctx, view) => {
    const viewing = await repositories.viewings.find(ctx.paramValues.id)
    if (viewing === null) {
      view.setTitle('Viewing not found')
      return blocks.callout(`No viewing with id ${ctx.paramValues.id}.`).setTone('warning')
    }

    view
      .setTitle(`${viewing.property.reference} with ${viewing.contact.name}`)
      .setDescription(`${viewingStatus.label(viewing.status)} · ${viewing.property.addressLine}`)

    return blocks
      .panel([
        blocks
          .datalist(viewing)
          .setFields([
            ...viewings.pick('property', 'contact', 'agent', 'deal', 'scheduledAt'),
            ...viewings.pick('durationMinutes', 'status'),
            ...(viewing.status === 'completed' ? viewings.pick('interestLevel', 'feedback') : []),
            ...(viewing.status === 'cancelled' ? viewings.pick('cancelReason') : []),
          ]),
      ])
      .setTitle('Viewing', { icon: 'bookings' })
      .setActions(
        viewing.status === 'scheduled'
          ? [
              submitTo(completeViewing, [viewing.id], { text: 'Complete' })
                .setDialog({ title: 'How did it go?', submitLabel: 'Save feedback' })
                .setFields([viewings.get('interestLevel'), viewings.get('feedback')])
                .withInitialData({ interestLevel: 'medium' }),
              submitTo(rescheduleViewing, [viewing.id], { text: 'Reschedule' })
                .setDialog({ title: 'Move the viewing', submitLabel: 'Move' })
                .setFields([viewings.get('scheduledAt'), viewings.get('durationMinutes')])
                .withInitialData({
                  scheduledAt: viewing.scheduledAt,
                  durationMinutes: viewing.durationMinutes,
                }),
              submitTo(markNoShow, [viewing.id], { text: 'No show' }).setDialog({
                title: `${viewing.contact.name} did not come?`,
                submitLabel: 'Mark no show',
              }),
              submitTo(cancelViewing, [viewing.id], { text: 'Cancel' })
                .setDialog({ title: 'Cancel the viewing', submitLabel: 'Cancel viewing' })
                .setFields([viewings.get('cancelReason')]),
            ]
          : []
      )
  })

export default viewings
