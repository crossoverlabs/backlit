import { charts, fields, widget } from '@backlit/sdk'
import { queueDefinitions } from '../config.ts'
import { store } from '../runtime.ts'

export const queueOptions = queueDefinitions.map((q) => ({ value: q.name, label: q.name }))
export const jobStates = [
  { value: 'waiting', label: 'Waiting', tone: 'neutral' },
  { value: 'active', label: 'Active', tone: 'info' },
  { value: 'delayed', label: 'Delayed', tone: 'warning' },
  { value: 'failed', label: 'Failed', tone: 'danger' },
  { value: 'completed', label: 'Completed', tone: 'success' },
  { value: 'prioritized', label: 'Prioritized', tone: 'neutral' },
  { value: 'waiting-children', label: 'Waiting for children', tone: 'neutral' },
  { value: 'unknown', label: 'Removed', tone: 'neutral' },
] as const
export const dateField = (name: string, label: string) =>
  fields.date(name, { label, displayVariant: 'datetime' })
export function historyChart(queue?: string) {
  return widget()
    .setTitle('Completed and failed jobs')
    .setDescription('Observed terminal events by minute. Last 30 minutes, UTC.')
    .setChart(
      charts
        .line(
          store
            .history(queue)
            .map((row) => ({ ...row, time: new Date(row.time).toISOString().slice(11, 16) }))
        )
        .setFields({
          x: fields.date('time', { label: 'Time (UTC)', precision: 'time' }),
          series: [
            fields.number('completed', { label: 'Completed' }),
            fields.number('failed', { label: 'Failed' }),
          ],
        })
    )
}
export function code(value: unknown) {
  const text = typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? 'No value')
  // A longer fence prevents job data from becoming Markdown instructions or links.
  const length = Math.max(3, ...Array.from(text.matchAll(/`+/g), (m) => m[0].length + 1))
  const fence = '`'.repeat(length)
  return `${fence}\n${text.slice(0, 40000)}${text.length > 40000 ? '\n[Display limited to 40,000 characters]' : ''}\n${fence}`
}
export function message(error: unknown) {
  const text = error instanceof Error ? error.message : 'Operation failed.'
  if (/connect|ECONN|ETIMEDOUT|Stream isn't writeable|Command timed out|max retries/i.test(text))
    return 'Redis is unavailable. Start Redis, then try again.'
  return text
}
