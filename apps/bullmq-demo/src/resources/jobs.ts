import type { ViewDefinition } from '@backlit/sdk'
import type { Block } from '@backlit/contract'
import { z } from 'zod'
import { blocks, defineResource, fields, submitTo, visitTo } from '@backlit/sdk'
import { queues, store } from '../runtime.ts'
import { queueShow } from './queues.ts'
import { code, dateField, jobStates, message } from './shared.ts'
import { jobTimeline, timelineEvents } from '../services/job_timeline.ts'
const resource = defineResource('jobs', [])
const retry = resource.action(
  'retry',
  ['queue', 'id'],
  z.object({ reset: z.boolean().default(false) }),
  async (ctx) => {
    try {
      return ctx
        .refresh()
        .notify(
          await queues.operate(ctx.paramValues.queue, ctx.paramValues.id, 'retry', ctx.data.reset)
        )
    } catch (error) {
      return ctx.fail(message(error))
    }
  }
)
const rerun = resource.action('rerun', ['queue', 'id'], z.object({}), async (ctx) => {
  try {
    return ctx
      .refresh()
      .notify(await queues.operate(ctx.paramValues.queue, ctx.paramValues.id, 'rerun'))
  } catch (error) {
    return ctx.fail(message(error))
  }
})
const promote = resource.action('promote', ['queue', 'id'], z.object({}), async (ctx) => {
  try {
    return ctx
      .refresh()
      .notify(await queues.operate(ctx.paramValues.queue, ctx.paramValues.id, 'promote'))
  } catch (error) {
    return ctx.fail(message(error))
  }
})
const cancel = resource.action('cancel', ['queue', 'id'], z.object({}), async (ctx) => {
  try {
    const result = await queues.operate(ctx.paramValues.queue, ctx.paramValues.id, 'cancel')
    return ctx.redirectTo(queueShow, [ctx.paramValues.queue]).notify(result)
  } catch (error) {
    return ctx.fail(message(error))
  }
})
const enqueue = resource.action(
  'add',
  ['queue'],
  z.object({
    to: z.email(),
    delay: z.coerce.number().min(0).max(86400),
    attempts: z.coerce.number().int().min(1).max(10),
  }),
  async (ctx) => {
    try {
      const job = await queues.enqueue(ctx.paramValues.queue, ctx.data)
      return ctx.redirectTo(jobShow, [ctx.paramValues.queue, job.id!]).notify('Demo job added.')
    } catch (error) {
      return ctx.fail(message(error))
    }
  }
)
export const jobCreate: ViewDefinition<'jobs', 'create', readonly ['queue']> = resource.view(
  'create',
  ['queue'],
  (ctx, view) => {
    queues.queue(ctx.paramValues.queue)
    view.setTitle('Add demo job')
    const builder = blocks.form(enqueue)
    return blocks
      .section('Add demo job')
      .setDescription(
        'These workers simulate work. They do not send email or call external services.'
      )
      .setContent([
        builder
          .setContent([
            builder.fields(
              fields.text('to', { label: 'Recipient email' }),
              fields.number('delay', { label: 'Start delay in seconds' }),
              fields.number('attempts', { label: 'Maximum attempts' })
            ),
          ])
          .withInitialData({ to: 'alice@example.com', delay: 0, attempts: 1 })
          .setSubmitAction({ label: 'Add job' }),
      ])
  }
)
export const jobShow: ViewDefinition<'jobs', 'show', readonly ['queue', 'id']> = resource.view(
  'show',
  ['queue', 'id'],
  (ctx, view) => {
    const { queue: name, id } = ctx.paramValues
    queues.queue(name)
    view.setTitle(`Job ${id}`)
    view.setBreadcrumb({}, { ancestors: [visitTo(queueShow, [name], { text: name })] })
    return blocks.zone<Block>('live', async () => {
      try {
        const job = await queues.job(name, id)
        const row = await queues.jobRow(job)
        const dependencies = await job.getDependenciesCount()
        const hasChildren = Object.values(dependencies).some((count) => count > 0)
        const protectedJob = Boolean(job.parentKey || job.repeatJobKey || hasChildren)
        const children = hasChildren
          ? await job.getDependencies({
              processed: { count: 25 },
              unprocessed: { count: 25 },
              failed: { count: 25 },
              ignored: { count: 25 },
            })
          : undefined
        const childRows = children
          ? [
              ...Object.keys(children.processed ?? {}).map((key) => ({ key, state: 'Processed' })),
              ...(children.unprocessed ?? []).map((key) => ({ key, state: 'Unprocessed' })),
              ...(children.failed ?? []).map((key) => ({ key, state: 'Failed' })),
              ...Object.keys(children.ignored ?? {}).map((key) => ({ key, state: 'Ignored' })),
            ].slice(0, 100)
          : []
        const actions = [
          submitTo(retry, [name, id], {
            text: 'Retry job',
            skip: row.state !== 'failed' || protectedJob,
          })
            .withInitialData({ reset: false })
            .setDialog({
              title: 'Retry this failed job?',
              description: 'The same job and payload will run again.',
              submitLabel: 'Retry job',
            })
            .setFields([fields.boolean('reset', { label: 'Reset attempt counters' })]),
          submitTo(rerun, [name, id], {
            text: 'Rerun job',
            skip: row.state !== 'completed' || protectedJob,
          }).setDialog({
            title: 'Run this job again?',
            description:
              'The same job and payload will run again. External effects can occur again.',
            submitLabel: 'Rerun job',
          }),
          submitTo(promote, [name, id], {
            text: 'Run now',
            skip: row.state !== 'delayed' || protectedJob,
          }).setDialog({ title: 'Run this delayed job now?', submitLabel: 'Run now' }),
          submitTo(cancel, [name, id], {
            text: row.state === 'active' ? 'Request cancellation' : 'Cancel job',
            intent: 'destructive',
            skip:
              !['active', 'waiting', 'delayed', 'prioritized', 'paused'].includes(row.state) ||
              protectedJob,
          }).setDialog({
            title: 'Cancel this job?',
            description:
              row.state === 'active'
                ? 'The demo worker must confirm cancellation. Completed effects cannot be reversed.'
                : 'The pending job will be removed from Redis. Activity will retain this action.',
            submitLabel: 'Cancel job',
          }),
        ]
        const logs = await queues.connectedQueue(name).getJobLogs(id, 0, 99, false)
        const events = store.jobEvents(name, id)
        const history = jobTimeline(events, row)
        const gaps = store.eventGaps(name, job.timestamp, job.finishedOn ?? Date.now())
        const notices = [
          ...(protectedJob
            ? [
                blocks
                  .callout('This job belongs to a flow or schedule. Change it through its owner.')
                  .setTone('info'),
              ]
            : []),
          ...(row.error.startsWith('Cancelled:')
            ? [
                blocks
                  .callout(
                    'The worker confirmed cancellation. BullMQ stores the job in the failed state.'
                  )
                  .setTone('warning'),
              ]
            : []),
          ...(queues.eventErrors.has(name)
            ? [
                blocks
                  .callout('Event recording is reconnecting. New events may be delayed.')
                  .setTone('warning'),
              ]
            : []),
          ...(events.length && (!events.some((event) => event.type === 'added') || gaps.length)
            ? [blocks.callout('Some earlier events are unavailable.').setTone('warning')]
            : []),
        ]
        return [
          ...(notices.length ? [blocks.section().setContent(notices)] : []),
          blocks
            .section()
            .setActions(actions)
            .setAside([
              blocks.panel([
                blocks
                  .datalist({
                    ...row,
                    maximum: job.opts.attempts ?? 1,
                    parent: job.parentKey ?? 'None',
                    schedule: job.repeatJobKey ?? 'None',
                  })
                  .setFields([
                    fields.enum('state', jobStates, { label: 'State', displayVariant: 'badge' }),
                    fields.text('progress', { label: 'Progress' }),
                    fields.number('attempts', { label: 'Attempts made' }),
                    fields.number('maximum', { label: 'Maximum attempts' }),
                    fields.text('parent', { label: 'Parent' }),
                    fields.text('schedule', { label: 'Schedule' }),
                  ]),
              ]),
            ])
            .setContent([
              blocks
                .panel([
                  ...(history.length
                    ? [
                        blocks.timeline(history, (item, event) =>
                          item.setFields({
                            time: dateField('time', 'Time'),
                            title: fields.enum('type', timelineEvents, { displayVariant: 'text' }),
                            marker: fields.enum('type', timelineEvents),
                            description: event.detail
                              ? fields.text('detail', { label: 'Reason' })
                              : undefined,
                            meta: [
                              ...(event.attempts
                                ? [fields.text('attempts', { label: 'Attempts' })]
                                : []),
                              ...(event.due !== null ? [dateField('due', 'Scheduled for')] : []),
                            ],
                          })
                        ),
                      ]
                    : [blocks.callout('No recorded events are available for this job.')]),
                ])
                .setTitle('Timeline'),
              blocks.panel([
                blocks.tabs([
                  blocks
                    .tab('logs', 'Logs')
                    .setCount(logs.count)
                    .setContent(
                      logs.logs.length
                        ? [
                            blocks.datalist({ logs: code(logs.logs.join('\n')) }).setFields([
                              fields.text('logs', {
                                label: 'Latest 100 log lines',
                                format: 'markdown',
                              }),
                            ]),
                          ]
                        : [blocks.callout('This job has no log entries.')]
                    ),
                  blocks.tab('error', 'Error').setContent(
                    row.error || job.stacktrace?.length
                      ? [
                          blocks
                            .datalist({
                              error: code({ reason: job.failedReason, stacktrace: job.stacktrace }),
                            })
                            .setFields([
                              fields.text('error', { label: 'Failure', format: 'markdown' }),
                            ]),
                        ]
                      : [blocks.callout('This job has no recorded error.')]
                  ),
                  blocks
                    .tab('payload', 'Payload')
                    .setContent([
                      blocks
                        .datalist({ payload: code(job.data) })
                        .setFields([
                          fields.text('payload', { label: 'Payload', format: 'markdown' }),
                        ]),
                    ]),
                  blocks.tab('options', 'Options').setContent([
                    blocks
                      .datalist({
                        options: code(job.opts),
                        dependencies: code(dependencies),
                      })
                      .setFields([
                        fields.text('options', { label: 'Options', format: 'markdown' }),
                        fields.text('dependencies', {
                          label: 'Dependency counts',
                          format: 'markdown',
                        }),
                      ]),
                  ]),
                  blocks
                    .tab('result', 'Result')
                    .setContent(
                      row.state === 'completed'
                        ? [
                            blocks
                              .datalist({ result: code(job.returnvalue) })
                              .setFields([
                                fields.text('result', { label: 'Result', format: 'markdown' }),
                              ]),
                          ]
                        : [blocks.callout('This job has no completed result.')]
                    ),
                ]),
              ]),
              ...(childRows.length
                ? [
                    blocks
                      .panel([
                        blocks
                          .table(childRows)
                          .setFields([
                            fields.text('key', { label: 'Redis job key' }),
                            fields.text('state', { label: 'Dependency state' }),
                          ]),
                      ])
                      .setTitle('Child references')
                      .setDescription(
                        'Up to 100 child references. Dependency counts show the full totals.'
                      ),
                  ]
                : []),
            ]),
        ]
      } catch (error) {
        return blocks.section().setContent([blocks.callout(message(error)).setTone('danger')])
      }
    })
  }
)
export default resource
