import { blocks, charts, defineResource, fields, linkTo, widget, widgets } from '@backlit/sdk'

import { subscriberSource } from '../enums/main.ts'
import { repositories } from '../container.ts'
import { newsletterShow } from './newsletters.ts'

/**
 * The one period of the page. Each stat compares it with the period before
 * it, and each section shows it.
 */
const PERIOD_DAYS = 30

/** A rate of the report. `0.42` shows as 42%. */
const rate = (name: string, label: string) =>
  fields.number(name, { label, format: 'percent', decimals: 1 })

const dashboard = defineResource('dashboard', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Newsletter' }),
  fields.date('sentAt', { label: 'Date', displayVariant: 'date' }),
  fields.number('sent', { label: 'Emails sent', format: 'integer' }),
  rate('openRate', 'Open rate'),
  rate('clickRate', 'Click rate'),
  rate('bounceRate', 'Bounce rate'),
])

const countFormat = new Intl.NumberFormat('en-GB')
const percentFormat = new Intl.NumberFormat('en-GB', {
  style: 'percent',
  maximumFractionDigits: 0,
})

/**
 * The tone of a change: success when it goes the good way, danger when it
 * goes the bad way, and neutral when it stays.
 */
function changeTone(value: number, prior: number, higherIsBetter = true) {
  if (value === prior) return 'neutral'
  return value > prior === higherIsBetter ? 'success' : 'danger'
}

/** Where the new subscribers of each source came from, as the end of a sentence. */
const SOURCE_PHRASES: Record<(typeof subscriberSource.values)[number], string> = {
  form: 'came from the signup form',
  manual: 'were added by the editor',
}

dashboard.view('overview').use(async (_, view) => {
  view.setTitle('Dashboard')

  const [activeByDay, movement, engagement, growth, sources, sends, topLinks] = await Promise.all([
    // One day more than the period, so the first day is the day before it.
    repositories.subscribers.activeByDay(PERIOD_DAYS + 1),
    repositories.subscribers.movement(PERIOD_DAYS),
    repositories.deliveries.engagement(PERIOD_DAYS),
    repositories.subscribers.growthByDay(PERIOD_DAYS),
    repositories.subscribers.countsBySource(PERIOD_DAYS),
    repositories.deliveries.ratesByNewsletter(PERIOD_DAYS),
    repositories.deliveries.topLinksOverall(PERIOD_DAYS),
  ])

  const activeNow = activeByDay.at(-1)?.active ?? 0
  const activeBefore = activeByDay.at(0)?.active ?? 0
  const latest = sends.at(-1)
  const topSource = [...sources].sort((a, b) => b.total - a.total)[0]
  const topLink = topLinks[0]

  return blocks
    .section('Dashboard')
    .setDescription(`Last ${PERIOD_DAYS} days, compared with the ${PERIOD_DAYS} days before`)
    .setContent([
      // How the newsletter does, in four numbers.
      widgets.group([
        widget()
          .setTitle('Subscribers')
          .setStat({
            value: activeNow,
            field: fields.number('active', { format: 'integer' }),
            prior: activeBefore,
            delta: 'percent',
            tone: changeTone(activeNow, activeBefore),
          }),
        widget()
          .setTitle('Open rate')
          .setStat({
            value: engagement.openRate,
            field: rate('openRate', 'Open rate'),
            prior: engagement.priorOpenRate,
            delta: 'absolute',
            tone: changeTone(engagement.openRate, engagement.priorOpenRate),
          }),
        widget()
          .setTitle('Click rate')
          .setStat({
            value: engagement.clickRate,
            field: rate('clickRate', 'Click rate'),
            prior: engagement.priorClickRate,
            delta: 'absolute',
            tone: changeTone(engagement.clickRate, engagement.priorClickRate),
          }),
        widget()
          .setTitle('Unsubscribes')
          .setStat({
            value: movement.unsubscribed,
            field: fields.number('unsubscribed', { format: 'integer' }),
            prior: movement.priorUnsubscribed,
            delta: 'absolute',
            tone: changeTone(movement.unsubscribed, movement.priorUnsubscribed, false),
          }),
      ]),

      // Is the audience growing?
      blocks
        .section('Audience')
        .setDescription(
          movement.subscribed === 0 && movement.unsubscribed === 0
            ? 'No new subscribers and no unsubscribes'
            : `${countFormat.format(movement.subscribed)} new, ${countFormat.format(movement.unsubscribed)} unsubscribed`
        )
        .setContent([
          widgets.group([
            widget().setChart(
              charts
                .line(growth)
                .setFields({
                  x: fields.date('day', { label: 'Day', precision: 'day' }),
                  series: [
                    fields.number('subscribed', { label: 'New', format: 'integer' }),
                    fields.number('unsubscribed', { label: 'Unsubscribed', format: 'integer' }),
                  ],
                })
                .setOptions({ curveType: 'monotone' })
            ),
          ]),
        ]),

      // Do people read what the editor sends?
      blocks
        .section('Engagement')
        .setDescription(
          latest === undefined
            ? 'No newsletter sent'
            : `Latest issue: ${percentFormat.format(latest.openRate)} opened, ${percentFormat.format(latest.clickRate)} clicked`
        )
        .setContent(
          sends.length === 0
            ? []
            : [
                widgets.group([
                  widget().setChart(
                    charts
                      .line(sends)
                      .setFields({
                        x: fields.text('subject', { label: 'Newsletter' }),
                        series: [
                          rate('openRate', 'Opens'),
                          rate('clickRate', 'Clicks'),
                          rate('bounceRate', 'Bounces'),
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
              ]
        ),

      // Which channel brings subscribers, and what readers click.
      blocks.group([
        blocks
          .section('Sources')
          .setDescription(
            topSource === undefined || topSource.total === 0
              ? 'No new subscribers'
              : `Most new subscribers ${SOURCE_PHRASES[topSource.source]}`
          )
          .setContent([
            widgets.group([
              widget().setChart(
                charts
                  .barList(sources)
                  .setFields({
                    label: fields.enum('source', subscriberSource.options, { label: 'Source' }),
                    value: fields.number('total', { label: 'Subscribers', format: 'integer' }),
                  })
                  // Each source keeps its colour when the order of the bars changes.
                  .setColor((row) => (row.source === 'form' ? 1 : 2))
              ),
            ]),
          ]),
        blocks
          .section('Top links')
          .setDescription(
            topLink === undefined
              ? 'No clicks'
              : `${topLink.url.replace(/^https?:\/\//, '')} got the most clicks`
          )
          .setContent(
            topLinks.length === 0
              ? []
              : [
                  widgets.group([
                    widget().setChart(
                      // The bar shows the link without its protocol, as the report does.
                      charts
                        .barList(
                          topLinks.map((link) => ({
                            ...link,
                            url: link.url.replace(/^https?:\/\//, ''),
                          }))
                        )
                        .setFields({
                          label: fields.text('url', { label: 'Link' }),
                          value: fields.number('clicks', { label: 'Clicks', format: 'integer' }),
                        })
                    ),
                  ]),
                ]
          ),
      ]),

      // What the editor sent, and how each one did.
      blocks
        .section('Recent newsletters')
        .setDescription(
          sends.length === 0
            ? 'No newsletter sent'
            : `${countFormat.format(sends.length)} ${sends.length === 1 ? 'newsletter' : 'newsletters'} sent`
        )
        .setContent(
          sends.length === 0
            ? []
            : [
                blocks.panel([
                  blocks
                    .table([...sends].reverse())
                    .setFields(
                      dashboard.pick(
                        'subject',
                        'sent',
                        'openRate',
                        'clickRate',
                        'bounceRate',
                        'sentAt'
                      )
                    )
                    .onRowClick(
                      linkTo(
                        () => newsletterShow,
                        (row) => [row.id]
                      )
                    ),
                ]),
              ]
        ),
    ])
})

export default dashboard
