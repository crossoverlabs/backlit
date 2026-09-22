import type { ViewDefinition } from '@backlit/sdk'
import type { Block } from '@backlit/contract'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { blocks, defineResource, fields, linkTo, submitTo, visitTo } from '@backlit/sdk'
import { queues, store } from '../runtime.ts'
import { code, dateField, message, queueOptions } from './shared.ts'
const resource = defineResource('schedules', [])
const schema = z
  .object({
    queue: z.literal('emails'),
    id: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .regex(/^[a-zA-Z0-9_-]+$/, 'Use letters, numbers, underscores, or hyphens.'),
    mode: z.enum(['interval', 'cron']),
    every: z.coerce.number().int().min(1).max(86400),
    pattern: z.string().max(100).default(''),
    timezone: z
      .string()
      .min(1)
      .max(100)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat('en', { timeZone: value })
          return true
        } catch {
          return false
        }
      }, 'Enter a valid time zone, for example UTC.'),
    to: z.email(),
    attempts: z.coerce.number().int().min(1).max(10),
  })
  .refine((v) => v.mode !== 'cron' || v.pattern.trim().length > 0, {
    message: 'Enter a cron expression.',
    path: ['pattern'],
  })
const scheduleFields = [
  fields.enum('queue', queueOptions, { label: 'Queue' }),
  fields.text('id', { label: 'Schedule ID' }),
  fields.enum(
    'mode',
    [
      { value: 'interval', label: 'Fixed interval' },
      { value: 'cron', label: 'Cron expression' },
    ],
    { label: 'Schedule type' }
  ),
  fields.number('every', { label: 'Interval in seconds' }),
  fields.text('pattern', { label: 'Cron expression' }),
  fields.text('timezone', { label: 'Time zone' }),
  fields.text('to', { label: 'Recipient email' }),
  fields.number('attempts', { label: 'Maximum attempts' }),
]
async function saveSchedule(input: z.infer<typeof schema>) {
  const { queue: name, id, mode, every, pattern, timezone, to, attempts } = input
  await queues
    .queue(name)
    .upsertJobScheduler(
      id,
      mode === 'interval' ? { every: every * 1000 } : { pattern: pattern.trim(), tz: timezone },
      {
        name: 'send-email',
        data: { to },
        opts: {
          attempts,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: { count: 500 },
          removeOnFail: { count: 500 },
        },
      }
    )
  store.log(name, id, 'save schedule', 'completed', JSON.stringify(input))
}
const create = resource.action('create', schema, async (ctx) => {
  try {
    if (await queues.connectedQueue(ctx.data.queue).getJobScheduler(ctx.data.id))
      return ctx.fail('This schedule ID already exists. Open it to make changes.')
    await saveSchedule(ctx.data)
    return ctx.redirectTo(scheduleList).notify('Schedule created.')
  } catch (error) {
    store.log(ctx.data.queue, ctx.data.id, 'create schedule', 'failed', message(error))
    return ctx.fail(message(error))
  }
})
const update = resource.action('update', ['queue', 'id'], schema, async (ctx) => {
  try {
    if (ctx.data.queue !== ctx.paramValues.queue || ctx.data.id !== ctx.paramValues.id)
      return ctx.fail('The queue and schedule ID cannot change. Create another schedule instead.')
    if (!(await queues.connectedQueue(ctx.data.queue).getJobScheduler(ctx.data.id)))
      return ctx.fail('This schedule no longer exists.')
    await saveSchedule(ctx.data)
    return ctx.redirectTo(scheduleList).notify('Schedule saved.')
  } catch (error) {
    store.log(ctx.data.queue, ctx.data.id, 'update schedule', 'failed', message(error))
    return ctx.fail(message(error))
  }
})
const remove = resource.action('remove', ['queue', 'id'], z.object({}), async (ctx) => {
  try {
    const removed = await queues
      .connectedQueue(ctx.paramValues.queue)
      .removeJobScheduler(ctx.paramValues.id)
    if (!removed) return ctx.fail('This schedule no longer exists.')
    store.log(ctx.paramValues.queue, ctx.paramValues.id, 'remove schedule', 'completed')
    return ctx.redirectTo(scheduleList).notify('Schedule removed. Jobs already active can finish.')
  } catch (error) {
    return ctx.fail(message(error))
  }
})
const scheduleCreate: ViewDefinition<'schedules', 'create', readonly []> = resource.view(
  'create',
  (_ctx, view) => {
    view.setTitle('Create schedule')
    const builder = blocks.form(create)
    return blocks
      .section('Create schedule')
      .setDescription(
        'Use an interval or a cron expression. The interval is ignored for cron schedules. The cron expression and time zone are ignored for intervals.'
      )
      .setContent([
        builder
          .setContent([builder.fields(...scheduleFields)])
          .withInitialData({
            queue: 'emails',
            id: `schedule-${randomUUID().slice(0, 8)}`,
            mode: 'interval',
            every: 60,
            pattern: '',
            timezone: 'UTC',
            to: 'alice@example.com',
            attempts: 1,
          })
          .setSubmitAction({ label: 'Create schedule' }),
      ])
  }
)
export const scheduleEdit: ViewDefinition<'schedules', 'edit', readonly ['queue', 'id']> =
  resource.view('edit', ['queue', 'id'], async (ctx, view) => {
    const { queue: name, id } = ctx.paramValues
    view.setTitle(`Schedule ${id}`)
    try {
      const schedule = await queues.connectedQueue(name).getJobScheduler(id)
      if (!schedule) return blocks.callout('This schedule no longer exists.').setTone('warning')
      const builder = blocks.form(update)
      const initial = {
        queue: name,
        id,
        mode: schedule.pattern ? 'cron' : 'interval',
        every: Number(schedule.every ?? 60000) / 1000,
        pattern: schedule.pattern ?? '',
        timezone: schedule.tz ?? 'UTC',
        to: String(schedule.template?.data?.to ?? 'alice@example.com'),
        attempts: schedule.template?.opts?.attempts ?? 1,
      }
      return blocks
        .section('Schedule settings')
        .setDescription(
          'Keep the queue and ID unchanged. A schedule creates its next job when the previous job starts.'
        )
        .setActions([
          submitTo(remove, [name, id], {
            text: 'Remove schedule',
            intent: 'destructive',
          }).setDialog({
            title: 'Remove this schedule?',
            description: 'Future jobs will stop. Jobs already active can finish.',
            submitLabel: 'Remove schedule',
          }),
        ])
        .setContent([
          builder
            .setContent([builder.fields(...scheduleFields)])
            .withInitialData(initial)
            .setSubmitAction({ label: 'Save schedule' }),
          blocks
            .datalist({ definition: code(schedule) })
            .setFields([
              fields.text('definition', { label: 'Current definition', format: 'markdown' }),
            ]),
        ])
    } catch (error) {
      return blocks.callout(message(error)).setTone('danger')
    }
  })
export const scheduleList: ViewDefinition<'schedules', 'list', readonly []> = resource.view(
  'list',
  (_ctx, view) => {
    view.setTitle('Schedules')
    return blocks
      .section('Job schedules')
      .setActions([
        visitTo(scheduleCreate, [], { text: 'Create schedule', mode: 'drawer', primary: true }),
      ])
      .setContent([
        blocks.zone<Block>('live', async () => {
          const results = await Promise.all(
            [...queues.queues.keys()].map(async (name) => {
              try {
                return {
                  name,
                  rows: (await queues.connectedQueue(name).getJobSchedulers(0, 99, true)).map(
                    (s) => ({
                      queue: name,
                      id: s.key,
                      name: s.name,
                      schedule: s.pattern ?? `Every ${Number(s.every) / 1000} seconds`,
                      timezone: s.tz ?? 'UTC',
                      next: s.next ?? null,
                    })
                  ),
                  error: false,
                }
              } catch {
                return { name, rows: [], error: true }
              }
            })
          )
          const rows = results.flatMap((r) => r.rows)
          return [
            ...results
              .filter((r) => r.error)
              .map((r) =>
                blocks
                  .callout(`Cannot read schedules for ${r.name}. Check Redis.`)
                  .setTone('danger')
              ),
            ...(rows.length
              ? [
                  blocks
                    .table(rows)
                    .setFields([
                      fields.text('queue', { label: 'Queue' }),
                      fields.text('id', { label: 'ID' }),
                      fields.text('name', { label: 'Job' }),
                      fields.text('schedule', { label: 'Schedule' }),
                      fields.text('timezone', { label: 'Time zone' }),
                      dateField('next', 'Next job'),
                    ])
                    .onRowClick(linkTo(scheduleEdit, (row) => [row.queue, row.id])),
                ]
              : [
                  blocks.callout(
                    'No schedules found. Create a schedule to add recurring demo jobs.'
                  ),
                ]),
            blocks.callout(
              'Shows up to 100 schedules per queue. Scheduled jobs can run late when workers are busy.'
            ),
          ]
        }),
      ])
  }
)
export default resource
