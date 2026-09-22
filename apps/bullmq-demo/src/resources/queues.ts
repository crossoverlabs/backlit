import type { ViewDefinition } from '@backlit/sdk'
import type { Block } from '@backlit/contract'
import { z } from 'zod'
import {
  blocks,
  charts,
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  linkTo,
  widget,
  widgets,
} from '@backlit/sdk'
import { queues, store } from '../runtime.ts'
import { jobShow } from './jobs.ts'
import { dateField, jobStates, message } from './shared.ts'
import {
  durationLabel,
  jobSegments,
  jobTiming,
  readQueueJobs,
  readQueueMetrics,
} from '../services/queue_page.ts'
const resource = defineResource('queues', [])
const pager = definePaginator({ perPage: 25 })
const jobFilters = defineFilters([
  filters.text('id').setLabel('Job ID'),
  filters.text('priority').setLabel('Priority (exact number)'),
])
const jobStatus = defineFilters([filters.select('state', jobSegments).setLabel('Job state')])
const metricFilters = defineFilters([
  filters
    .select('period', [
      { value: 'day', label: 'Today' },
      { value: 'week', label: 'This week' },
      { value: 'month', label: 'This month' },
    ])
    .setLabel('Period'),
])
resource.action('pause', ['queue'], z.object({}), async (ctx) => {
  try {
    await queues.connectedQueue(ctx.paramValues.queue).pause()
    store.log(ctx.paramValues.queue, 'queue', 'pause', 'completed')
    return ctx.refresh().notify('Queue paused. Active jobs continue.')
  } catch (error) {
    store.log(ctx.paramValues.queue, 'queue', 'pause', 'failed', message(error))
    return ctx.fail(message(error))
  }
})
resource.action('resume', ['queue'], z.object({}), async (ctx) => {
  try {
    await queues.connectedQueue(ctx.paramValues.queue).resume()
    store.log(ctx.paramValues.queue, 'queue', 'resume', 'completed')
    return ctx.refresh().notify('Queue resumed.')
  } catch (error) {
    store.log(ctx.paramValues.queue, 'queue', 'resume', 'failed', message(error))
    return ctx.fail(message(error))
  }
})
const settingsSchema = z
  .object({
    concurrency: z.coerce.number().int().min(0).max(100),
    max: z.coerce.number().int().min(0).max(100000),
    duration: z.coerce.number().int().min(0).max(86400000),
  })
  .refine((v) => v.max === 0 || v.duration > 0, {
    message: 'Set a period greater than zero for the rate limit.',
    path: ['duration'],
  })
const save = resource.action('configure', ['queue'], settingsSchema, async (ctx) => {
  const name = ctx.paramValues.queue
  try {
    const queue = queues.connectedQueue(name)
    const before = await queues.snapshot(name)
    if (!before.online) return ctx.fail('Redis is unavailable. Start Redis, then try again.')
    const { concurrency, max, duration } = ctx.data
    if (concurrency) await queue.setGlobalConcurrency(concurrency)
    else await queue.removeGlobalConcurrency()
    if (max) await queue.setGlobalRateLimit(max, duration)
    else await queue.removeGlobalRateLimit()
    store.log(
      name,
      'queue',
      'configure',
      'completed',
      JSON.stringify({
        before: { concurrency: before.concurrency, max: before.max, duration: before.duration },
        after: ctx.data,
      })
    )
    return ctx.redirectTo(queueShow, [name]).notify('Queue limits saved.')
  } catch (error) {
    store.log(name, 'queue', 'configure', 'failed', message(error))
    return ctx.fail(
      `${message(error)} Read the current limits before you retry. A prior setting may have been saved.`
    )
  }
})
export const queueSettings: ViewDefinition<'queues', 'settings', readonly ['queue']> =
  resource.view('settings', ['queue'], async (ctx, view) => {
    const snapshot = await queues.snapshot(ctx.paramValues.queue)
    view.setTitle(`Configure ${snapshot.name}`)
    if (!snapshot.online)
      return blocks
        .callout('Redis is unavailable. Start Redis, then reload this page.')
        .setTone('danger')
    const builder = blocks.form(save)
    return blocks
      .section('Queue limits')
      .setDescription(
        'These limits apply across all workers. Set a limit to 0 to remove it. Worker settings can impose a lower limit.'
      )
      .setContent([
        builder
          .setContent([
            builder.fields(
              fields.number('concurrency', { label: 'Maximum active jobs' }),
              fields.number('max', { label: 'Jobs per period' }),
              fields.number('duration', { label: 'Period in milliseconds' })
            ),
          ])
          .withInitialData({
            concurrency: snapshot.concurrency ?? 0,
            max: snapshot.max ?? 0,
            duration: snapshot.duration ?? 1000,
          })
          .setSubmitAction({ label: 'Save limits' }),
      ])
  })
export const queueShow: ViewDefinition<'queues', 'show', readonly ['queue']> = resource.view(
  'show',
  ['queue'],
  (ctx, view) => {
    const name = ctx.paramValues.queue
    queues.queue(name)
    view.setTitle(name)
    return [
      blocks.zone('summary', { filters: metricFilters }, async (ctx, block) => {
        const period = ctx.parse(block).filters.values.period ?? 'day'
        const frame = blocks.section('Queue performance').setFilters(block.state.filters)
        try {
          const queue = queues.connectedQueue(name)
          const [metrics, workers, paused] = await Promise.all([
            readQueueMetrics(queue, period),
            queue
              .getWorkers()
              .then((rows) => (rows.every((row) => row.id) ? rows.length : null))
              .catch(() => null),
            queue.isPaused(),
          ])
          const chartData = metrics.buckets.map((bucket) => ({
            time:
              period === 'day'
                ? new Date(bucket.time).toISOString().slice(11, 16)
                : new Date(bucket.time).toISOString().slice(0, 10),
            completed: bucket.completed,
            failed: bucket.failed,
            average: bucket.averageDuration === null ? null : bucket.averageDuration / 1000,
            maximum: bucket.maximumDuration === null ? null : bucket.maximumDuration / 1000,
          }))
          const timeAxis = fields.date('time', {
            label: 'UTC',
            precision: period === 'day' ? 'time' : 'day',
          })
          const rates =
            metrics.total > 0
              ? [
                  widget()
                    .setTitle('Success rate', { icon: 'success' })
                    .setStat({
                      value: metrics.successRate!,
                      field: fields.number('rate', { format: 'percent', decimals: 1 }),
                      description: `${metrics.completed}/${metrics.total}`,
                    }),
                  widget()
                    .setTitle('Failure rate', { icon: 'error' })
                    .setStat({
                      value: metrics.failureRate!,
                      field: fields.number('rate', { format: 'percent', decimals: 1 }),
                      description: `${metrics.failed}/${metrics.total}`,
                    }),
                ]
              : []
          const workerMetric =
            workers === null
              ? null
              : widget()
                  .setTitle('Listening workers', { icon: 'theme-system' })
                  .setStat({
                    value: workers,
                    field: fields.number('workers', { format: 'integer' }),
                  })
          if (workers === 0) {
            workerMetric?.setFootnote('Disconnected', { icon: 'error', tone: 'danger' })
          } else if (paused) {
            workerMetric?.setFootnote('Queue paused', { icon: 'warning', tone: 'warning' })
          }
          return frame.setContent([
            widgets.group([
              ...rates,
              widget()
                .setTitle('Throughput', { icon: 'trending-up' })
                .setStat({
                  value: metrics.throughput,
                  field: fields.number('rate', { decimals: 2 }),
                  description: '(per minute)',
                }),
              ...(workerMetric ? [workerMetric] : []),
            ]),
            ...(workers === null
              ? [
                  blocks
                    .callout(
                      'Worker count is unavailable. Redis did not provide worker connection records.'
                    )
                    .setTone('warning'),
                ]
              : []),
            widgets.group([
              widget()
                .setTitle('Job volume')
                .setDescription(`${metrics.total} finished jobs`)
                .setChart(
                  charts
                    .line(chartData)
                    .setFields({
                      x: timeAxis,
                      series: [
                        fields.number('completed', { label: 'Completed', format: 'integer' }),
                        fields.number('failed', { label: 'Failed', format: 'integer' }),
                      ],
                    })
                    .setOptions({ minValue: 0, showLegend: true, showTooltip: true })
                ),
              widget()
                .setTitle('Execution time')
                .setDescription(
                  metrics.durationCount > 0
                    ? `Average ${durationLabel(metrics.averageDuration!)} · Maximum ${durationLabel(metrics.maximumDuration!)}`
                    : 'Average and maximum unavailable'
                )
                .setChart(
                  charts
                    .line(chartData)
                    .setFields({
                      x: timeAxis,
                      series: [
                        fields.number('average', { label: 'Average (seconds)', decimals: 3 }),
                        fields.number('maximum', { label: 'Maximum (seconds)', decimals: 3 }),
                      ],
                    })
                    .setOptions({
                      minValue: 0,
                      connectNulls: false,
                      showLegend: true,
                      showTooltip: true,
                    })
                ),
            ]),
            ...(metrics.total === 0
              ? [
                  blocks
                    .callout(
                      'No retained jobs finished in this period. Success rate, failure rate, and execution times are unavailable.'
                    )
                    .setIcon('info'),
                ]
              : metrics.durationCount < metrics.total
                ? [
                    blocks
                      .callout(
                        `${metrics.total - metrics.durationCount} jobs have no valid execution timestamps and are excluded from execution-time metrics.`
                      )
                      .setTone('warning'),
                  ]
                : []),
          ])
        } catch (error) {
          return frame.setContent([blocks.callout(message(error)).setTone('danger')])
        }
      }),
      blocks.zone(
        'jobs',
        { filters: jobFilters, status: jobStatus, paginator: pager },
        async (ctx, block) => {
          const { filters, status, paginator } = ctx.parse(block)
          const frame = blocks
            .section('Jobs')
            .setDescription('All retained jobs, across all dates.')
            .setFilters(block.state.filters)
          try {
            const result = await readQueueJobs(queues.connectedQueue(name), {
              state: status.values.state,
              id: filters.values.id,
              priority: filters.values.priority,
              page: paginator.values.page,
            })
            const now = Date.now()
            const rows = result.rows.map((job) => {
              const timing = jobTiming(job, now)
              return {
                ...job,
                displayId: `#${job.id}`,
                priorityLabel: job.priority === 0 ? '-' : String(job.priority),
                duration: durationLabel(timing.elapsed),
                timing: timing.timing,
              }
            })
            return frame.setContent([
              blocks.segments(block.state.status, {
                counts: result.counts,
                tones: {
                  failed: 'danger',
                  active: 'info',
                  completed: 'success',
                  delayed: 'warning',
                },
                labels: { all: 'All jobs' },
              }),
              blocks.panel([
                blocks
                  .table(rows)
                  .setFields([
                    fields.group('job', [fields.text('name'), fields.text('displayId')], {
                      label: 'Job',
                    }),
                    fields.enum('state', jobStates, { label: 'State', displayVariant: 'badge' }),
                    fields.text('priorityLabel', { label: 'Priority' }),
                    fields.group('elapsed', [fields.text('duration'), fields.text('timing')], {
                      label: 'Time',
                    }),
                    dateField('timestamp', 'Added'),
                  ])
                  .setPaginator(block.state.paginator, { total: result.total })
                  .onRowClick(
                    linkTo(
                      () => jobShow,
                      (row) => [name, row.id]
                    )
                  ),
              ]),
            ])
          } catch (error) {
            return frame.setContent([blocks.callout(message(error)).setTone('danger')])
          }
        }
      ),
    ]
  }
)
export const queueList = resource.view('list', (_ctx, view) => {
  view.setTitle('Queues')
  return blocks.zone<Block>('live', async () =>
    blocks
      .section('Registered queues')
      .setDescription('Each queue uses the demo Redis connection and prefix.')
      .setContent([
        blocks
          .table(
            (await queues.snapshots()).map((s) => ({
              ...s,
              state: !s.online ? 'Offline' : s.paused ? 'Paused' : 'Running',
              waiting: s.online ? s.waiting : null,
              active: s.online ? s.active : null,
              failed: s.online ? s.failed : null,
              workers: s.online ? s.workers : null,
            }))
          )
          .setFields([
            fields.text('name', { label: 'Queue' }),
            fields.text('description', { label: 'Purpose' }),
            fields.text('state', { label: 'State' }),
            fields.number('waiting', { label: 'Waiting' }),
            fields.number('active', { label: 'Active' }),
            fields.number('failed', { label: 'Failed' }),
            fields.number('workers', { label: 'Workers' }),
          ])
          .onRowClick(linkTo(queueShow, (row) => [row.name])),
      ])
  )
})
export default resource
