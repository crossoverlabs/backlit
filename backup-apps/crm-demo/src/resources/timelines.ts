import { z } from 'zod'
import { blocks, defineResource, fields, linkTo, submitTo } from '@backlit/sdk'

import { leadDetail } from './leads.ts'
import { services, repositories } from '../container.ts'

/**
 * Five timelines, one per kind of panel Backlit will build: CRM, ecommerce,
 * HR, finance, and operations. The CRM one reads real rows. The other four
 * hold literal rows in this file, so what the page shows is what the code
 * here says and nothing else.
 */
const timelines = defineResource('timelines', [])

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
const daysAgo = (days: number) => hoursAgo(days * 24)
const daysAhead = (days: number) => hoursAgo(-days * 24)
const day = (date: Date) => date.toISOString().slice(0, 10)

/* 1. CRM: a lead's activities, viewings, offers and tasks. Real rows. */

const entryKinds = [
  { value: 'activity', label: 'Activity', tone: 'info' },
  { value: 'viewing', label: 'Viewing', tone: 'success' },
  { value: 'offer', label: 'Offer', tone: 'warning' },
  { value: 'task', label: 'Task', tone: 'neutral' },
] as const

/* 2. Ecommerce: one order, from placement to fulfilment. */

const orderEventKinds = [
  { value: 'placed', label: 'Placed', tone: 'neutral' },
  { value: 'paid', label: 'Paid', tone: 'success' },
  { value: 'comment', label: 'Comment', tone: 'info' },
  { value: 'customer', label: 'Customer', tone: 'warning' },
  { value: 'fulfilled', label: 'Fulfilled', tone: 'success' },
] as const

type OrderEvent = { at: string; sentence: string } & (
  | { kind: 'fulfilled'; carrier: string; tracking: string }
  | { kind: 'customer'; detail: string }
  | { kind: 'comment'; comment: string }
  | { kind: 'paid'; gateway: string; reference: string }
  | { kind: 'placed'; channel: string }
)

const orderEvents: OrderEvent[] = [
  {
    kind: 'fulfilled',
    at: hoursAgo(3),
    sentence: 'Order fulfilled by the warehouse',
    carrier: 'Delhivery',
    tracking: 'DL4419820031',
  },
  {
    kind: 'customer',
    at: hoursAgo(20),
    sentence: 'Meera Iyer changed the shipping address',
    detail: 'Through the order status page',
  },
  {
    kind: 'comment',
    at: hoursAgo(26),
    sentence: 'Kabir Shah left a comment',
    comment: 'Customer called. She wants delivery after 6 pm, gate code 4471.',
  },
  {
    kind: 'paid',
    at: daysAgo(2),
    sentence: 'Payment of ₹4,299 captured',
    gateway: 'Razorpay',
    reference: 'pay_NfK9d2',
  },
  { kind: 'placed', at: daysAgo(2), sentence: 'Order #1042 placed', channel: 'Online store' },
]

/* 3. HR: an employee's history, with a change that takes effect later. */

const historyKinds = [
  { value: 'hired', label: 'Hired', tone: 'success' },
  { value: 'job_change', label: 'Job change', tone: 'info' },
  { value: 'compensation', label: 'Compensation', tone: 'warning' },
  { value: 'leave', label: 'Leave', tone: 'neutral' },
] as const

const departments = [
  { value: 'ops', label: 'Operations' },
  { value: 'finance', label: 'Finance' },
] as const

type HistoryEntry = { effectiveOn: string; sentence: string; changedBy: string } & (
  | { kind: 'hired' | 'job_change'; department: 'ops' | 'finance' }
  | { kind: 'compensation'; salary: number }
  | { kind: 'leave' }
)

const employeeHistory: HistoryEntry[] = [
  {
    kind: 'job_change',
    effectiveOn: day(new Date(daysAhead(25))),
    sentence: 'Promoted to Senior analyst',
    changedBy: 'Priya Nair, HR',
    department: 'finance',
  },
  {
    kind: 'leave',
    effectiveOn: day(new Date(daysAgo(12))),
    sentence: 'On leave for 5 days',
    changedBy: 'Self-service',
  },
  {
    kind: 'compensation',
    effectiveOn: day(new Date(daysAgo(190))),
    sentence: 'Annual salary revised',
    changedBy: 'Priya Nair, HR',
    salary: 1_400_000,
  },
  {
    kind: 'hired',
    effectiveOn: day(new Date(daysAgo(560))),
    sentence: 'Joined as Analyst',
    changedBy: 'Priya Nair, HR',
    department: 'ops',
  },
]

/* 4. Finance: one payment's lifecycle, oldest first. */

const paymentStatuses = [
  { value: 'started', label: 'Started', tone: 'neutral' },
  { value: 'authorized', label: 'Authorized', tone: 'info' },
  { value: 'failed', label: 'Failed', tone: 'danger' },
  { value: 'captured', label: 'Captured', tone: 'success' },
  { value: 'paid_out', label: 'Paid out', tone: 'success' },
] as const

type PaymentAttempt = {
  status: 'started' | 'authorized' | 'failed' | 'captured' | 'paid_out'
  at: string
  sentence: string
  amount: number
  reference: string
  failure: string | null
}

const paymentAttempts: PaymentAttempt[] = [
  {
    status: 'started',
    at: '2026-09-03T14:11:02Z',
    sentence: 'Payment started for $89.00',
    amount: 89,
    reference: 'pi_3NkQ2a',
    failure: null,
  },
  {
    status: 'failed',
    at: '2026-09-03T14:11:40Z',
    sentence: 'Authorization declined',
    amount: 89,
    reference: 'ch_4PmX1c',
    failure: 'The card was declined by the issuer (insufficient_funds).',
  },
  {
    status: 'authorized',
    at: '2026-09-03T14:12:17Z',
    sentence: 'Payment authorized on a second card',
    amount: 89,
    reference: 'ch_4PmX2d',
    failure: null,
  },
  {
    status: 'captured',
    at: '2026-09-03T14:12:19Z',
    sentence: 'Payment captured',
    amount: 89,
    reference: 'ch_4PmX2d',
    failure: null,
  },
  {
    status: 'paid_out',
    at: '2026-09-05T02:00:00Z',
    sentence: 'Paid out to account ending 7710',
    amount: 86.62,
    reference: 'po_3NkR8b',
    failure: null,
  },
]

/* 5. Operations: one incident, oldest first, with notes that can be deleted. */

const incidentKinds = [
  { value: 'triggered', label: 'Triggered', tone: 'danger' },
  { value: 'acknowledged', label: 'Acknowledged', tone: 'warning' },
  { value: 'escalated', label: 'Escalated', tone: 'danger' },
  { value: 'note', label: 'Note', tone: 'info' },
  { value: 'resolved', label: 'Resolved', tone: 'success' },
] as const

type IncidentEvent = { id: string; at: string; sentence: string } & (
  | { kind: 'triggered' | 'escalated'; source: string }
  | { kind: 'acknowledged' | 'resolved'; sinceTrigger: string }
  | { kind: 'note'; note: string }
)

const incidentEvents: IncidentEvent[] = [
  {
    id: 'e1',
    kind: 'triggered',
    at: '2026-09-05T09:41:05Z',
    sentence: 'Checkout latency above 2 s for 5 minutes',
    source: 'Datadog monitor',
  },
  {
    id: 'e2',
    kind: 'escalated',
    at: '2026-09-05T09:46:05Z',
    sentence: 'Escalated to the platform on-call after no acknowledgement',
    source: 'Escalation policy',
  },
  {
    id: 'e3',
    kind: 'acknowledged',
    at: '2026-09-05T09:47:30Z',
    sentence: 'Acknowledged by Dev Kapoor',
    sinceTrigger: '6 min after trigger',
  },
  {
    id: 'e4',
    kind: 'note',
    at: '2026-09-05T09:58:12Z',
    sentence: 'Dev Kapoor added a note',
    note: 'Rolled back checkout-api to v2.14.0. Latency recovering.',
  },
  {
    id: 'e5',
    kind: 'resolved',
    at: '2026-09-05T10:09:44Z',
    sentence: 'Resolved by Dev Kapoor',
    sinceTrigger: '28 min after trigger',
  },
]

const deleteNote = timelines.action('delete-note', ['id'], z.object({})).use(async (ctx) => {
  return ctx.notify({ text: `This page is a study. Note ${ctx.paramValues.id} stays.` })
})

/* The view */

timelines.view('studies').use(async (_, view) => {
  view.setTitle('Timelines').setDescription('One timeline per kind of panel Backlit will build.')

  const { rows: leads } = await repositories.leads.list({
    where: { status: ['qualified'] },
    sort: [],
    page: 1,
    perPage: 1,
  })
  const lead = leads[0]
  const entries =
    lead === undefined
      ? []
      : (await services.timeline.forSubject({ leadId: lead.id }, 12)).map((entry) => ({
          ...entry,
          agentName: entry.agent?.name ?? null,
        }))

  return [
    blocks.section().setContent([
      blocks
        .panel([
          blocks
            .timeline(entries)
            .setFields({
              marker: fields.enum('kind', entryKinds),
              time: fields.date('at', { displayVariant: 'relative' }),
              title: fields.text('title'),
              description: fields.text('agentName'),
              meta: fields.text('status'),
              body: fields.text('body'),
            })
            .onRowClick(
              linkTo(
                () => leadDetail,
                () => [lead?.id ?? '']
              )
            ),
        ])
        .setTitle(`CRM: ${lead?.contact.name ?? 'a lead'}`, { icon: 'customers' })
        .setDescription('A record timeline over the lead timeline service. Real rows.'),
    ]),

    blocks.section().setContent([
      blocks
        .panel([
          blocks.timeline(orderEvents, (item, row) => {
            switch (row.kind) {
              case 'fulfilled':
                item.setFields({
                  marker: fields.enum('kind', orderEventKinds),
                  time: fields.date('at', { displayVariant: 'relative' }),
                  title: fields.text('sentence'),
                  meta: [fields.text('carrier'), fields.text('tracking')],
                })
                return
              case 'customer':
                item.setFields({
                  marker: fields.enum('kind', orderEventKinds),
                  time: fields.date('at', { displayVariant: 'relative' }),
                  title: fields.text('sentence'),
                  description: fields.text('detail'),
                })
                return
              case 'comment':
                item.setFields({
                  marker: fields.enum('kind', orderEventKinds),
                  time: fields.date('at', { displayVariant: 'relative' }),
                  title: fields.text('sentence'),
                  body: fields.text('comment'),
                })
                return
              case 'paid':
                item.setFields({
                  marker: fields.enum('kind', orderEventKinds),
                  time: fields.date('at', { displayVariant: 'relative' }),
                  title: fields.text('sentence'),
                  meta: [fields.text('gateway'), fields.text('reference')],
                })
                return
              case 'placed':
                item.setFields({
                  marker: fields.enum('kind', orderEventKinds),
                  time: fields.date('at', { displayVariant: 'relative' }),
                  title: fields.text('sentence'),
                  description: fields.text('channel'),
                })
            }
          }),
        ])
        .setTitle('Ecommerce: order #1042', { icon: 'orders' })
        .setDescription('An item timeline. System, staff, and customer events.'),
    ]),

    blocks.section().setContent([
      blocks
        .panel([
          blocks.timeline(employeeHistory, (item, row) => {
            item.setFields({
              marker: fields.enum('kind', historyKinds),
              time: fields.date('effectiveOn', { precision: 'day' }),
              title: fields.text('sentence'),
              description: fields.text('changedBy'),
              meta:
                row.kind === 'compensation'
                  ? fields.number('salary', {
                      format: 'currency',
                      currency: 'INR',
                    })
                  : row.kind === 'leave'
                    ? undefined
                    : fields.enum('department', departments, { displayVariant: 'badge' }),
            })
          }),
        ])
        .setTitle('HR: Ananya Rao', { icon: 'teams' })
        .setDescription('An item timeline. Effective dates, one in the future.'),
    ]),

    blocks.section().setContent([
      blocks
        .panel([
          blocks.timeline(paymentAttempts).setFields({
            marker: fields.enum('status', paymentStatuses),
            time: fields.date('at', { displayVariant: 'datetime' }),
            title: fields.text('sentence'),
            meta: [
              fields.number('amount', { format: 'currency', currency: 'USD' }),
              fields.text('reference'),
            ],
            body: fields.text('failure'),
          }),
        ])
        .setTitle('Finance: payment pi_3NkQ2a', { icon: 'payments' })
        .setDescription('A record timeline, oldest first.'),
    ]),

    blocks.section().setContent([
      blocks
        .panel([
          blocks.timeline(incidentEvents, (item, row) => {
            item.setFields({
              marker: fields.enum('kind', incidentKinds),
              time: fields.date('at', { displayVariant: 'time' }),
              title: fields.text('sentence'),
              description: 'source' in row ? fields.text('source') : undefined,
              meta: 'sinceTrigger' in row ? fields.text('sinceTrigger') : undefined,
              body: row.kind === 'note' ? fields.text('note') : undefined,
            })
            if (row.kind === 'note') {
              item.setActions([submitTo(deleteNote, [row.id], { text: 'Delete note' })])
            }
          }),
        ])
        .setTitle('Operations: INC-4021', { icon: 'activity' })
        .setDescription('An item timeline, oldest first. A note carries an action.'),
    ]),
  ]
})

export default timelines
