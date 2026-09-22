import { z } from 'zod'
import {
  blocks,
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  linkTo,
  submitTo,
  visitTo,
} from '@backlit/sdk'

import { rupees } from './support.ts'
import { leadDetail } from './leads.ts'
import { dealDetail } from './deals.ts'
import { viewingDetail } from './viewings.ts'
import { repositories } from '../container.ts'
import {
  dealStage,
  leadIntent,
  leadSource,
  offerStatus,
  taskPriority,
  notificationKind,
} from '../enums/main.ts'
import type { NotificationRow } from '../types.ts'

/**
 * What an agent must see: a feed where every row is about a different
 * record and was caused by a different kind of actor. The rows share no
 * fields, so the list describes each row on its own ([[0161]]).
 */
const notifications = defineResource('notifications', [
  fields.text('id', { label: 'ID' }),
  fields.enum('kind', notificationKind.options, { label: 'Kind' }),
  fields.date('createdAt', { label: 'When', displayVariant: 'relative' }),
])

const listFilters = defineFilters([filters.toggle('unread').setLabel('Unread only')])
const listPaginator = definePaginator({ perPage: 25 })

/* Presentation */

/** The badge an unread row shows. Only one option exists: a read row shows nothing. */
const unreadOptions = [{ value: 'unread', label: 'New', tone: 'info' }] as const

/** The sentence and the values each kind draws, computed once per row. */
function present(row: NotificationRow) {
  const actor = row.actor.name
  const subject = row.subject.label
  const data = row.data

  const sentence = {
    lead_assigned: `${actor} assigned you the lead from ${subject}`,
    lead_replied: `${actor} replied on their lead`,
    deal_stage_changed: `${actor} moved ${subject} to ${dealStage.is(data.to) ? dealStage.label(data.to) : String(data.to)}`,
    offer_received: `${actor} offered ${rupees.format(Number(data.amount))} on ${subject}`,
    viewing_scheduled: `${actor} booked a viewing at ${subject}`,
    viewing_cancelled: `${actor} cancelled the viewing at ${subject}`,
    task_assigned: `${actor} assigned you "${subject}"`,
    task_due: `"${subject}" is due`,
  }[row.kind]

  return {
    ...row,
    sentence,
    actorName: actor,
    kindLabel: notificationKind.label(row.kind),
    subjectLabel: subject,
    state: row.readAt === null ? 'unread' : null,
    message: typeof data.message === 'string' ? data.message : null,
    reason: typeof data.reason === 'string' ? data.reason : null,
    source: typeof data.source === 'string' ? data.source : null,
    intent: typeof data.intent === 'string' ? data.intent : null,
    stage: typeof data.to === 'string' ? data.to : null,
    offerStatus: typeof data.status === 'string' ? data.status : null,
    priority: typeof data.priority === 'string' ? data.priority : null,
    dueAt: typeof data.dueAt === 'string' ? data.dueAt : null,
    scheduledAt: typeof data.scheduledAt === 'string' ? data.scheduledAt : null,
  }
}

type Presented = ReturnType<typeof present>

/* Actions */

const markRead = notifications.action('read', ['id'], z.object({})).use(async (ctx) => {
  const row = await repositories.notifications.markRead(ctx.paramValues.id)
  if (row === null) ctx.fail('This notification no longer exists.')
  return ctx.refresh()
})

const markAllRead = notifications.action('read-all', z.object({})).use(async (ctx) => {
  const count = await repositories.notifications.markAllRead(ctx.agent.id)
  return ctx.refresh().notify({
    text: count === 0 ? 'Nothing was unread.' : `${count} marked as read.`,
    tone: 'neutral',
  })
})

/* Views */

notifications.view(
  'list',
  { filters: listFilters, paginator: listPaginator }).use(async (ctx, view) => {
    view.setTitle('Notifications').setDescription('What happened around your work.')

    const { filters: applied, paginator } = ctx.parse(view)
    const { rows, total } = await repositories.notifications.list({
      where: { recipientAgentId: ctx.agent.id, ...(applied.unread ? { unread: true } : {}) },
      sort: [],
      ...paginator,
    })
    const unread = await repositories.notifications.countUnread(ctx.agent.id)

    const shared = {
      leading: fields.text('actorName'),
      title: fields.text('sentence'),
      trailing: notifications.get('createdAt'),
    }
    const unreadBadge = fields.enum('state', unreadOptions, { displayVariant: 'badge' })
    const read = (row: Presented) =>
      submitTo(markRead, [row.id], { text: 'Mark read', skip: row.readAt !== null })

    const feed = blocks
      .list(rows.map(present), (item, row) => {
        switch (row.kind) {
          case 'lead_assigned':
            item
              .setFields({
                ...shared,
                description: fields.text('kindLabel'),
                meta: [
                  unreadBadge,
                  fields.enum('source', leadSource.options),
                  fields.enum('intent', leadIntent.options, { displayVariant: 'badge' }),
                ],
              })
              .onClick(linkTo(() => leadDetail, [row.subject.id]))
              .setActions([read(row), visitTo(leadDetail, [row.subject.id], { text: 'Open lead' })])
            return

          case 'lead_replied':
            item
              .setFields({
                ...shared,
                description: fields.text('message'),
                meta: [unreadBadge, fields.text('subjectLabel')],
              })
              .onClick(linkTo(() => leadDetail, [row.subject.id]))
              .setActions([read(row), visitTo(leadDetail, [row.subject.id], { text: 'Open lead' })])
            return

          case 'deal_stage_changed':
            item
              .setFields({
                ...shared,
                description: fields.text('kindLabel'),
                meta: [
                  unreadBadge,
                  fields.enum('stage', dealStage.options, { displayVariant: 'badge' }),
                ],
              })
              .onClick(linkTo(() => dealDetail, [row.subject.id]))
              .setActions([read(row), visitTo(dealDetail, [row.subject.id], { text: 'Open deal' })])
            return

          case 'offer_received':
            item
              .setFields({
                ...shared,
                description: fields.text('kindLabel'),
                meta: [
                  unreadBadge,
                  fields.enum('offerStatus', offerStatus.options, { displayVariant: 'badge' }),
                ],
              })
              .onClick(linkTo(() => dealDetail, [row.subject.id]))
              .setActions([read(row), visitTo(dealDetail, [row.subject.id], { text: 'Open deal' })])
            return

          case 'viewing_scheduled':
            item
              .setFields({
                ...shared,
                description: fields.text('kindLabel'),
                meta: [
                  unreadBadge,
                  fields.date('scheduledAt', { displayVariant: 'datetime', label: 'Scheduled' }),
                ],
              })
              .onClick(linkTo(() => viewingDetail, [row.subject.id]))
              .setActions([
                read(row),
                visitTo(viewingDetail, [row.subject.id], { text: 'Open viewing' }),
              ])
            return

          case 'viewing_cancelled':
            item
              .setFields({
                ...shared,
                description: fields.text('reason'),
                meta: [unreadBadge, fields.date('scheduledAt', { displayVariant: 'datetime' })],
              })
              .onClick(linkTo(() => viewingDetail, [row.subject.id]))
              .setActions([
                read(row),
                visitTo(viewingDetail, [row.subject.id], { text: 'Open viewing' }),
              ])
            return

          case 'task_assigned':
            item
              .setFields({
                ...shared,
                description: fields.text('kindLabel'),
                meta: [
                  unreadBadge,
                  fields.enum('priority', taskPriority.options, { displayVariant: 'badge' }),
                  fields.date('dueAt', { displayVariant: 'relative' }),
                ],
              })
              .setActions([read(row)])
            return

          case 'task_due':
            item
              .setFields({
                ...shared,
                description: fields.text('kindLabel'),
                meta: [unreadBadge, fields.date('dueAt', { displayVariant: 'relative' })],
              })
              .setActions([read(row)])
            return
        }
      })
      .setPaginator(view.state.paginator, { total })

    return blocks
      .panel([feed])
      .setTitle('Inbox', { icon: 'activity' })
      .setDescription(unread === 0 ? 'All read.' : `${unread} unread`)
      .setActions([submitTo(markAllRead, [], { text: 'Mark all read' })])
      .setFilters(view.state.filters)
  })

export default notifications
