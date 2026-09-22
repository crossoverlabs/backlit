import type { Block } from '@backlit/contract'
import type { ViewDefinition } from '@backlit/sdk'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { blocks, defineResource, fields, submitTo, visitTo } from '@backlit/sdk'
import { store } from '../runtime.ts'
import { dateField, message, queueOptions } from './shared.ts'
const resource = defineResource('alerts', [])
const metrics = [
  { value: 'backlog', label: 'Waiting job count' },
  { value: 'failure_rate', label: 'Failure rate (%)' },
  { value: 'active_duration', label: 'Active job duration (seconds)' },
  { value: 'no_workers', label: 'Waiting work without workers (0 or 1)' },
  { value: 'redis_down', label: 'Redis unavailable (0 or 1)' },
] as const
const schema = z
  .object({
    name: z.string().trim().min(1).max(100),
    queue: z.literal('emails'),
    metric: z.enum(['backlog', 'failure_rate', 'active_duration', 'no_workers', 'redis_down']),
    threshold: z.coerce.number().min(0).max(1000000),
    recovery: z.coerce.number().min(0).max(1000000),
    duration: z.coerce.number().int().min(0).max(86400),
    window: z.coerce.number().int().min(10).max(86400),
    repeat: z.coerce.number().int().min(10).max(86400),
    severity: z.enum(['warning', 'critical']),
  })
  .refine((r) => r.recovery <= r.threshold, {
    message: 'The recovery threshold must not exceed the trigger threshold.',
    path: ['recovery'],
  })
  .refine(
    (r) =>
      !['redis_down', 'no_workers'].includes(r.metric) || (r.threshold === 0 && r.recovery === 0),
    { message: 'Use zero for both thresholds with this metric.', path: ['threshold'] }
  )
  .refine((r) => r.metric !== 'failure_rate' || r.threshold <= 100, {
    message: 'Failure rate cannot exceed 100%.',
    path: ['threshold'],
  })
const ruleFields = [
  fields.text('name', { label: 'Rule name' }),
  fields.enum('queue', queueOptions, { label: 'Queue' }),
  fields.enum('metric', metrics, { label: 'Metric' }),
  fields.number('threshold', { label: 'Trigger above' }),
  fields.number('recovery', { label: 'Recover at or below' }),
  fields.number('duration', { label: 'Condition duration in seconds' }),
  fields.number('window', { label: 'Failure rate window in seconds' }),
  fields.number('repeat', { label: 'Repeat interval in seconds' }),
  fields.enum(
    'severity',
    [
      { value: 'warning', label: 'Warning' },
      { value: 'critical', label: 'Critical' },
    ],
    { label: 'Severity' }
  ),
]
const create = resource.action('create', schema, (ctx) => {
  const id = randomUUID()
  store.saveRule({ ...ctx.data, id, enabled: 1 })
  store.log(ctx.data.queue, id, 'create alert', 'completed', ctx.data.name)
  return ctx.redirectTo(alertList).notify('Alert rule created.')
})
const update = resource.action('update', ['id'], schema, (ctx) => {
  const existing = store.rules().find((r) => r.id === ctx.paramValues.id)
  if (!existing) return ctx.fail('This rule no longer exists.')
  store.saveRule({ ...ctx.data, id: existing.id, enabled: existing.enabled })
  store.log(
    ctx.data.queue,
    existing.id,
    'update alert',
    'completed',
    'Existing incident closed. The updated rule starts a new evaluation.'
  )
  return ctx.redirectTo(alertList).notify('Alert rule saved. Evaluation starts again.')
})
const toggle = resource.action('toggle', ['id'], z.object({}), (ctx) => {
  try {
    store.toggleRule(ctx.paramValues.id)
    store.log('alerts', ctx.paramValues.id, 'toggle rule', 'completed')
    return ctx.refresh().notify('Alert rule state changed.')
  } catch (error) {
    return ctx.fail(message(error))
  }
})
const acknowledge = resource.action('acknowledge', ['id'], z.object({}), (ctx) => {
  try {
    store.acknowledge(ctx.paramValues.id)
    store.log('alerts', ctx.paramValues.id, 'acknowledge', 'completed')
    return ctx.refresh().notify('Incident acknowledged. Reminders are stopped.')
  } catch (error) {
    return ctx.fail(message(error))
  }
})
const createView: ViewDefinition<'alerts', 'create', readonly []> = resource.view(
  'create',
  (_ctx, view) => {
    view.setTitle('Create alert rule')
    const builder = blocks.form(create)
    return blocks
      .section('Create alert rule')
      .setDescription(
        'The monitor runs every 5 seconds. Alerts appear in this app. No email or webhook is sent. For connection and worker checks, use zero for both thresholds.'
      )
      .setContent([
        builder
          .setContent([builder.fields(...ruleFields)])
          .withInitialData({
            name: 'Waiting jobs',
            queue: 'emails',
            metric: 'backlog',
            threshold: 10,
            recovery: 5,
            duration: 10,
            window: 60,
            repeat: 300,
            severity: 'warning',
          })
          .setSubmitAction({ label: 'Create rule' }),
      ])
  }
)
const editView: ViewDefinition<'alerts', 'edit', readonly ['id']> = resource.view(
  'edit',
  ['id'],
  (ctx, view) => {
    view.setTitle('Edit alert rule')
    const rule = store.rules().find((r) => r.id === ctx.paramValues.id)
    if (!rule) return blocks.callout('This rule no longer exists.').setTone('warning')
    const builder = blocks.form(update)
    return blocks
      .section(rule.name)
      .setDescription(
        'Saving closes the current incident and starts evaluation with the new settings.'
      )
      .setContent([
        builder
          .setContent([builder.fields(...ruleFields)])
          .withInitialData(rule)
          .setSubmitAction({ label: 'Save rule' }),
      ])
  }
)
export const alertList: ViewDefinition<'alerts', 'list', readonly []> = resource.view(
  'list',
  (_ctx, view) => {
    view.setTitle('Alerts')
    return blocks
      .section('Alerts')
      .setDescription('The server evaluates rules even when the browser is closed.')
      .setActions([
        visitTo(createView, [], { text: 'Create alert rule', mode: 'drawer', primary: true }),
      ])
      .setContent([
        blocks.zone<Block>('live', () => {
          const rules = store
            .rules()
            .map((r) => ({ ...r, state: r.enabled ? 'Enabled' : 'Disabled' }))
          const incidents = store.incidents()
          return [
            blocks.section('Rules').setContent(
              rules.length
                ? [
                    blocks
                      .table(rules)
                      .setFields([
                        fields.text('name', { label: 'Rule' }),
                        fields.text('queue', { label: 'Queue' }),
                        fields.enum('metric', metrics, { label: 'Metric' }),
                        fields.number('threshold', { label: 'Trigger above' }),
                        fields.text('state', { label: 'State' }),
                      ])
                      .setRowActions([
                        visitTo(editView, (row) => [row.id], { text: 'Edit rule', mode: 'drawer' }),
                        submitTo(
                          toggle,
                          (row: (typeof rules)[number]) => [row.id],
                          (row) => ({ text: row.enabled ? 'Disable rule' : 'Enable rule' })
                        ).setDialog((row) => ({
                          title: row.enabled ? 'Disable this rule?' : 'Enable this rule?',
                          description: 'An existing incident closes when the rule state changes.',
                          submitLabel: row.enabled ? 'Disable rule' : 'Enable rule',
                        })),
                      ]),
                  ]
                : [
                    blocks.callout(
                      'No alert rules. Create a rule to monitor waiting jobs, failures, or connection health.'
                    ),
                  ]
            ),
            blocks
              .section('Incidents')
              .setDescription(
                'Latest 100 incidents. Acknowledged incidents stay open until the metric recovers.'
              )
              .setContent(
                incidents.length
                  ? [
                      blocks
                        .table(incidents)
                        .setFields([
                          fields.text('name', { label: 'Alert' }),
                          fields.text('queue', { label: 'Queue' }),
                          fields.enum(
                            'severity',
                            [
                              { value: 'warning', label: 'Warning', tone: 'warning' },
                              { value: 'critical', label: 'Critical', tone: 'danger' },
                            ],
                            { label: 'Severity', displayVariant: 'badge' }
                          ),
                          fields.text('status', { label: 'State' }),
                          fields.number('value', { label: 'Observed value' }),
                          fields.number('reminders', { label: 'Reminders' }),
                          dateField('opened', 'Opened'),
                          dateField('updated', 'Last change'),
                        ])
                        .setRowActions([
                          submitTo(
                            acknowledge,
                            (row) => [row.id],
                            (row) => ({ text: 'Acknowledge', skip: row.status !== 'open' })
                          ),
                        ]),
                    ]
                  : [blocks.callout('No incidents recorded.')]
              ),
            blocks.callout(
              'Failure rate uses observed terminal events and excludes operator cancellations. A full observation window is required after startup or a connection failure. Active duration checks inspect up to 100 active jobs per queue.'
            ),
          ]
        }),
      ])
  }
)
export default resource
