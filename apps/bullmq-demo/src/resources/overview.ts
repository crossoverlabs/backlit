import { blocks, defineResource, fields, linkTo, widget, widgets } from '@backlit/sdk'
import { queues, store } from '../runtime.ts'
import { queueShow } from './queues.ts'
import { dateField, historyChart } from './shared.ts'

const overview = defineResource('overview', [])
overview.view('show').use((_ctx, view) => {
  view.setTitle('Overview')
  return blocks.zone('live', async () => {
    const snapshots = await queues.snapshots()
    const online = snapshots.filter((s) => s.online)
    const incidents = store.openIncidents()
    const rows = snapshots.map((s) => ({
      ...s,
      health: !s.online
        ? 'offline'
        : s.paused
          ? 'paused'
          : s.workers === 0
            ? 'no_workers'
            : 'running',
      waiting: s.online ? s.waiting : null,
      active: s.online ? s.active : null,
      failed: s.online ? s.failed : null,
    }))
    return blocks
      .section('Queue operations')
      .setDescription(
        `Last checked ${new Date().toISOString().slice(11, 19)} UTC. Data refreshes every 5 seconds.`
      )
      .setContent([
        ...(online.length < snapshots.length
          ? [
              blocks
                .callout(
                  'Redis is unavailable for one or more queues. Counts for those queues are unknown.'
                )
                .setTone('danger'),
            ]
          : []),
        widgets.group([
          widget()
            .setTitle('Queues online')
            .setStat({ value: online.length, field: fields.number('online') }),
          ...(online.length === snapshots.length
            ? [
                widget()
                  .setTitle('Waiting jobs')
                  .setStat({
                    value: online.reduce((n, s) => n + s.waiting, 0),
                    field: fields.number('waiting'),
                  }),
                widget()
                  .setTitle('Active jobs')
                  .setStat({
                    value: online.reduce((n, s) => n + s.active, 0),
                    field: fields.number('active'),
                  }),
              ]
            : []),
          widget()
            .setTitle('Open incidents')
            .setStat({ value: incidents.length, field: fields.number('incidents') }),
        ]),
        blocks.panel([
          blocks
            .table(rows)
            .setFields([
              fields.text('name', { label: 'Queue' }),
              fields.enum(
                'health',
                [
                  { value: 'running', label: 'Running', tone: 'success' },
                  { value: 'paused', label: 'Paused', tone: 'warning' },
                  { value: 'offline', label: 'Offline', tone: 'danger' },
                  { value: 'no_workers', label: 'No workers', tone: 'warning' },
                ],
                { label: 'Health', displayVariant: 'badge' }
              ),
              fields.number('waiting', { label: 'Waiting' }),
              fields.number('active', { label: 'Active' }),
              fields.number('failed', { label: 'Failed' }),
            ])
            .onRowClick(
              linkTo(
                () => queueShow,
                (row) => [row.name]
              )
            ),
        ]),
        widgets.group([historyChart()]),
        blocks
          .section('Open incidents')
          .setContent(
            incidents.length
              ? [
                  blocks
                    .table(incidents)
                    .setFields([
                      fields.text('name', { label: 'Alert' }),
                      fields.text('queue', { label: 'Queue' }),
                      fields.text('status', { label: 'Status' }),
                      dateField('opened', 'Opened'),
                    ]),
                ]
              : [
                  blocks
                    .callout('No open incidents. Create an alert rule to monitor a queue.')
                    .setTone('success'),
                ]
          ),
      ])
  })
})
export default overview
