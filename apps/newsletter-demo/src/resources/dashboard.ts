import {
  charts,
  defineResource,
  fields,
  linkTo,
  panel,
  section,
  table,
  widget,
  widgets,
} from '@backlit/sdk'

import { subscriberSource } from '../enums/main.ts'
import { repositories } from '../container.ts'
import { newsletterShow } from './newsletters.ts'

/** How many days the two spark charts and their stats show. */
const TREND_DAYS = 30

/** A rate of the report. `0.42` shows as 42%. */
const rate = (name: string, label: string) =>
  fields.number(name, { label, format: 'percent', decimals: 1 })

const dashboard = defineResource('dashboard', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Newsletter' }),
  fields.date('sentAt', { label: 'Sent', displayVariant: 'datetime' }),
  fields.number('sent', { label: 'Emails', format: 'integer' }),
  rate('openRate', 'Open rate'),
  rate('clickRate', 'Click rate'),
  rate('bounceRate', 'Bounce rate'),
])

/** The sum of the `sent` counts of a list of days. */
function sumOfSent(days: { sent: number }[]) {
  return days.reduce((sum, day) => sum + day.sent, 0)
}

dashboard.view('overview', async (_, view) => {
  view.setTitle('Dashboard')

  const [activeByDay, sentByDay, growth, sources, rates, topLinks] = await Promise.all([
    repositories.subscribers.activeByDay(TREND_DAYS),
    // Two periods, so that the stat can compare the last period with the one before it.
    repositories.deliveries.sentByDay(TREND_DAYS * 2),
    repositories.subscribers.growthByWeek(12),
    repositories.subscribers.countsBySource(),
    repositories.deliveries.ratesByNewsletter(12),
    repositories.deliveries.topLinksOverall(5),
  ])

  const day = fields.date('day', { label: 'Day', precision: 'day' })
  const active = fields.number('active', { label: 'Active subscribers', format: 'integer' })
  const sent = fields.number('sent', { label: 'Emails sent', format: 'integer' })
  const sentBefore = sentByDay.slice(0, TREND_DAYS)
  const sentNow = sentByDay.slice(TREND_DAYS)

  return section().setContent([
    widgets.group([
      widget()
        .setTitle('Active subscribers')
        .setStat({
          value: activeByDay.at(-1)?.active ?? 0,
          field: active,
          prior: activeByDay.at(0)?.active ?? 0,
          delta: 'percent',
          tone: 'success',
        })
        .setChart(
          charts
            .sparkArea(activeByDay)
            .setFields({ x: day, series: active })
            .setOptions({ autoMinValue: true })
        )
        .setCaption(`Last ${TREND_DAYS} days`),
      widget()
        .setTitle('Emails sent')
        .setStat({
          value: sumOfSent(sentNow),
          field: sent,
          prior: sumOfSent(sentBefore),
          delta: 'percent',
        })
        .setChart(charts.sparkArea(sentNow).setFields({ x: day, series: sent }))
        .setCaption(`Last ${TREND_DAYS} days, compared with the ${TREND_DAYS} days before`),
    ]),
    widgets.group([
      widget()
        .setTitle('Subscriber growth')
        .setDescription('By week, the last 12 weeks')
        .setChart(
          charts
            .line(growth)
            .setFields({
              x: fields.date('week', { label: 'Week', precision: 'day' }),
              series: [
                fields.number('subscribed', { label: 'Subscribed', format: 'integer' }),
                fields.number('unsubscribed', { label: 'Unsubscribed', format: 'integer' }),
              ],
            })
            .setOptions({ curveType: 'monotone' })
        ),
    ]),
    widgets.group([
      widget()
        .setTitle('Rates by newsletter')
        .setDescription('The last 12 sent newsletters, the oldest first')
        .setChart(
          charts
            .line(rates)
            .setFields({
              x: fields.text('subject', { label: 'Newsletter' }),
              series: [
                rate('openRate', 'Open rate'),
                rate('clickRate', 'Click rate'),
                rate('bounceRate', 'Bounce rate'),
              ],
            })
            // A fixed axis, so that a small bounce rate does not fill the plot.
            .setOptions({ minValue: 0, maxValue: 1, startEndOnly: true })
            .onClick(
              linkTo(
                () => newsletterShow,
                (row) => [row.id]
              )
            )
        ),
    ]),
    widgets.group([
      widget()
        .setTitle('Subscribers by source')
        .setDescription('Active subscribers')
        .setChart(
          charts
            .barList(sources)
            .setFields({
              label: fields.enum('source', subscriberSource.options, { label: 'Source' }),
              value: fields.number('total', { label: 'Subscribers', format: 'integer' }),
            })
            // Each source keeps its colour when the order of the bars changes.
            .setColor((row) => (row.source === 'form' ? 1 : 3))
        ),
      widget()
        .setTitle('Top links')
        .setDescription('The links of all newsletters that got the most clicks')
        .setChart(
          charts.barList(topLinks).setFields({
            label: fields.text('url', { label: 'Link' }),
            value: fields.number('clicks', { label: 'Clicks', format: 'integer' }),
          })
        ),
    ]),
    panel([
      table([...rates].reverse())
        .setFields(
          dashboard.pick('subject', 'sent', 'openRate', 'clickRate', 'bounceRate', 'sentAt')
        )
        .onRowClick(
          linkTo(
            () => newsletterShow,
            (row) => [row.id]
          )
        ),
    ]).setTitle('Latest newsletters'),
  ])
})

export default dashboard
