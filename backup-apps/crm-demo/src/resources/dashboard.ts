import {
  blocks,
  charts,
  defineResource,
  fields,
  linkTo,
  visitTo,
  widget,
  widgets,
} from '@backlit/sdk'

import agents from './agents.ts'
import { dealList } from './deals.ts'
import { leadList } from './leads.ts'
import { rupees } from './support.ts'
import tasks, { taskActions, toTaskRow, taskList } from './tasks.ts'
import viewings, { viewingList, viewingDetail, viewingActions } from './viewings.ts'
import { services, repositories } from '../container.ts'
import { dealStage, leadSource, activityKind } from '../enums/main.ts'

/**
 * The agent's morning. The dashboard is a resource with one view and no
 * table of its own; every number comes from the dashboard service.
 */
const dashboard = defineResource('dashboard', [])

/* Two bar lists: the stage ranked by value with the count beside it, and the source by count. */
const stageFields = {
  label: fields.enum('stage', dealStage.options, { label: 'Stage' }),
  values: [
    fields.number('value', {
      label: 'Value',
      format: 'currency',
      currency: 'INR',
    }),
    fields.number('count', { label: 'Deals', format: 'integer' }),
  ],
}

const sourceFields = {
  label: fields.enum('source', leadSource.options, { label: 'Source' }),
  values: fields.number('count', { label: 'Leads', format: 'integer' }),
}

/* The headline figures are whole counts; the renderer formats them in the agent's locale. */
const count = fields.number('count', { format: 'integer' })

/* Compact, so each activity is one line: the kind on the rail, the entry, who and when. */
const activityFields = {
  marker: fields.enum('kind', activityKind.options, { label: 'Kind' }),
  time: fields.date('occurredAt', { label: 'When', displayVariant: 'relative' }),
  title: fields.text('summary', { label: 'Entry' }),
  meta: [
    fields.ref('agent', () => agents, { label: 'By', display: 'name' }),
    fields.text('outcome', { label: 'Outcome' }),
  ],
}

dashboard.view('home').use(async (ctx, view) => {
  view.setTitle('Dashboard').setDescription(`Good day, ${ctx.agent.name}.`)

  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const startOfTomorrow = new Date(startOfToday)
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1)

  const summary = await services.dashboard.summary(ctx.agent.id)
  const viewingsToday = await repositories.viewings.list({
    where: {
      agentId: ctx.agent.id,
      status: ['scheduled'],
      from: startOfToday,
      to: startOfTomorrow,
    },
    sort: [{ column: 'scheduledAt', direction: 'asc' }],
    page: 1,
    perPage: 20,
  })
  const overdue = await repositories.tasks.list({
    where: { assigneeId: ctx.agent.id, overdue: true },
    sort: [{ column: 'dueAt', direction: 'asc' }],
    page: 1,
    perPage: 10,
  })
  const recent = await repositories.activities.list({
    where: {},
    sort: [],
    page: 1,
    perPage: 10,
  })

  return [
    blocks.section().setContent([
      blocks
        .panel([
          widgets.group([
            widget()
              .setTitle('Active listings', { icon: 'products' })
              .setStat({
                value: summary.activeListings,
                field: count,
                description: `${summary.underOffer} under offer`,
              }),
            widget()
              .setTitle('New leads', { icon: 'customers' })
              .setStat({
                value: summary.newLeadsLast7Days,
                field: count,
                description: 'Last 7 days',
              }),
            widget()
              .setTitle('Viewings today', { icon: 'bookings' })
              .setStat({ value: summary.viewingsToday, field: count }),
            widget()
              .setTitle('Overdue tasks', { icon: 'availability' })
              .setStat({
                value: summary.overdueTasks,
                field: count,
                tone: summary.overdueTasks > 0 ? 'warning' : 'success',
              }),
            widget()
              .setTitle('Won this month', { icon: 'revenue' })
              .setStat({
                value: summary.wonThisMonth.count,
                field: count,
                description: `${rupees.format(summary.wonThisMonth.commission)} commission`,
              }),
          ]),
        ])
        .setTitle('Today', { icon: 'insights' }),
    ]),

    blocks
      .section()
      .setContent([
        blocks
          .panel([
            blocks
              .list(viewingsToday.rows)
              .setFields({
                leading: viewings.get('scheduledAt').configure({ displayVariant: 'time' }),
                title: viewings.get('property'),
                description: viewings.get('contact'),
                trailing: viewings.get('status'),
              })
              .onRowClick(
                linkTo(
                  () => viewingDetail,
                  (row) => [row.id]
                )
              )
              .setRowActions(viewingActions()),
          ])
          .setTitle('My viewings today', { icon: 'bookings' })
          .setDescription(
            viewingsToday.total === 0
              ? 'Nothing booked for today.'
              : `${viewingsToday.total} to run.`
          )
          .setActions([visitTo(viewingList, [], { text: 'All viewings' })]),

        blocks
          .panel([
            blocks
              .list(overdue.rows.map(toTaskRow))
              .setFields({
                title: tasks.get('title'),
                description: [tasks.get('subjectLabel'), tasks.get('priority')],
                trailing: tasks.get('dueAt').configure({ displayVariant: 'relative' }),
              })
              .setRowActions(taskActions()),
          ])
          .setTitle('My overdue tasks', { icon: 'availability' })
          .setDescription(
            overdue.total === 0 ? 'Nothing overdue.' : `${overdue.total} past due, oldest first.`
          )
          .setActions([visitTo(taskList, [], { text: 'All tasks' })]),

        blocks
          .panel([blocks.timeline(recent.rows).setFields(activityFields).setDensity('compact')])
          .setTitle('Recent activity', { icon: 'activity' })
          .setDescription('Across the agency.'),
      ])
      .setAside([
        blocks
          .panel([
            widget().setChart(
              charts
                .barList(summary.pipeline)
                .setFields(stageFields)
                .onClick(
                  linkTo(() => dealList, [], {
                    mode: 'drawer',
                    filters: (row) => ({ stage: [row.stage] }),
                  })
                )
            ),
          ])
          .setTitle('My pipeline', { icon: 'workflows' })
          .setDescription('Open deals by stage.'),

        blocks
          .panel([
            widget().setChart(
              charts
                .barList(summary.leadSourcesLast30Days)
                .setFields(sourceFields)
                .onClick(
                  linkTo(() => leadList, [], { filters: (row) => ({ source: [row.source] }) })
                )
            ),
          ])
          .setTitle('Lead sources', { icon: 'conversion' })
          .setDescription('Last 30 days, agency wide.'),
      ]),
  ]
})

export default dashboard
