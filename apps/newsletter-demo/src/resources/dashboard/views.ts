import { blocks, charts, fields, linkTo, widget, widgets } from '@backlit/sdk'

import { dashboard } from './resource.ts'
import { subscriberSource } from '../../enums/main.ts'
import { repositories } from '../../container.ts'
import { newsletterShow } from '../newsletters/views.ts'
import { changeTone, countFormat, percentFormat, rate, stripProtocol } from '../../presenters.ts'

/**
 * The one period of the page. Each stat compares it with the period before
 * it, and each section shows it.
 */
const PERIOD_DAYS = 30

/** Where the new subscribers of each source came from, as the end of a sentence. */
const SOURCE_PHRASES: Record<(typeof subscriberSource.values)[number], string> = {
  form: 'came from the signup form',
  manual: 'were added by the editor',
}

/** The fields of the four numbers at the top. */
const activeField = fields.number('active', { format: 'integer' })
const unsubscribedField = fields.number('unsubscribed', { format: 'integer' })
const openRateField = rate('openRate', 'Open rate')
const clickRateField = rate('clickRate', 'Click rate')

/** The axis and the series of the growth chart. */
const growthFields = {
  x: fields.date('day', { label: 'Day', precision: 'day' }),
  series: [
    fields.number('subscribed', { label: 'New', format: 'integer' }),
    fields.number('unsubscribed', { label: 'Unsubscribed', format: 'integer' }),
  ],
}

/** The axis and the series of the engagement chart. */
const engagementFields = {
  x: fields.text('subject', { label: 'Newsletter' }),
  series: [rate('openRate', 'Opens'), rate('clickRate', 'Clicks'), rate('bounceRate', 'Bounces')],
}

/** The two columns of a bar of the sources. */
const sourceFields = {
  label: fields.enum('source', subscriberSource.options, { label: 'Source' }),
  value: fields.number('total', { label: 'Subscribers', format: 'integer' }),
}

/** The two columns of a bar of the top links. */
const linkFields = {
  label: fields.text('url', { label: 'Link' }),
  value: fields.number('clicks', { label: 'Clicks', format: 'integer' }),
}

export const dashboardOverview = dashboard.view('overview').use(async (_, view) => {
  // Read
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

  // Derive
  const activeNow = activeByDay.at(-1)?.active ?? 0
  const activeBefore = activeByDay.at(0)?.active ?? 0
  const latest = sends.at(-1)
  const topSource = [...sources].sort((a, b) => b.total - a.total)[0]
  const topLink = topLinks[0]
  // The bar shows the link without its protocol, as the report does.
  const linkRows = topLinks.map((link) => ({ ...link, url: stripProtocol(link.url) }))
  const recentSends = [...sends].reverse()
  const audienceText =
    movement.subscribed === 0 && movement.unsubscribed === 0
      ? 'No new subscribers and no unsubscribes'
      : `${countFormat.format(movement.subscribed)} new, ${countFormat.format(movement.unsubscribed)} unsubscribed`
  const engagementText =
    latest === undefined
      ? 'No newsletter sent'
      : `Latest issue: ${percentFormat.format(latest.openRate)} opened, ${percentFormat.format(latest.clickRate)} clicked`
  const sourcesText =
    topSource === undefined || topSource.total === 0
      ? 'No new subscribers'
      : `Most new subscribers ${SOURCE_PHRASES[topSource.source]}`
  const linksText =
    topLink === undefined ? 'No clicks' : `${stripProtocol(topLink.url)} got the most clicks`
  const sendsText =
    sends.length === 0
      ? 'No newsletter sent'
      : `${countFormat.format(sends.length)} ${sends.length === 1 ? 'newsletter' : 'newsletters'} sent`

  // Describe the page
  view.setTitle('Dashboard')

  // Build. How the newsletter does, in four numbers.
  const subscribersWidget = widget()
    .setTitle('Subscribers')
    .setStat({
      value: activeNow,
      field: activeField,
      prior: activeBefore,
      delta: 'percent',
      tone: changeTone(activeNow, activeBefore),
    })
  const openRateWidget = widget()
    .setTitle('Open rate')
    .setStat({
      value: engagement.openRate,
      field: openRateField,
      prior: engagement.priorOpenRate,
      delta: 'absolute',
      tone: changeTone(engagement.openRate, engagement.priorOpenRate),
    })
  const clickRateWidget = widget()
    .setTitle('Click rate')
    .setStat({
      value: engagement.clickRate,
      field: clickRateField,
      prior: engagement.priorClickRate,
      delta: 'absolute',
      tone: changeTone(engagement.clickRate, engagement.priorClickRate),
    })
  const unsubscribesWidget = widget()
    .setTitle('Unsubscribes')
    .setStat({
      value: movement.unsubscribed,
      field: unsubscribedField,
      prior: movement.priorUnsubscribed,
      delta: 'absolute',
      tone: changeTone(movement.unsubscribed, movement.priorUnsubscribed, false),
    })
  const summaryGroup = widgets.group([
    subscribersWidget,
    openRateWidget,
    clickRateWidget,
    unsubscribesWidget,
  ])

  // Is the audience growing?
  const growthChart = charts
    .line(growth)
    .setFields(growthFields)
    .setOptions({ curveType: 'monotone' })
  const growthWidget = widget().setChart(growthChart)
  const growthGroup = widgets.group([growthWidget])
  const audienceSection = blocks
    .section('Audience')
    .setDescription(audienceText)
    .setContent([growthGroup])

  // Do people read what the editor sends? The chart and the table below open
  // the page of a newsletter.
  const openNewsletter = linkTo(newsletterShow, (row: (typeof sends)[number]) => [row.id])
  const engagementChart = charts
    .line(sends)
    .setFields(engagementFields)
    // A fixed axis, so that a small bounce rate does not fill the plot.
    .setOptions({ minValue: 0, maxValue: 1, startEndOnly: true })
    .onClick(openNewsletter)
  const engagementWidget = widget().setChart(engagementChart)
  const engagementGroup = widgets.group([engagementWidget])
  const engagementContent = sends.length === 0 ? [] : [engagementGroup]
  const engagementSection = blocks
    .section('Engagement')
    .setDescription(engagementText)
    .setContent(engagementContent)

  // Which channel brings subscribers, and what readers click.
  const sourcesChart = charts
    .barList(sources)
    .setFields(sourceFields)
    // Each source keeps its colour when the order of the bars changes.
    .setColor((row) => (row.source === 'form' ? 1 : 2))
  const sourcesWidget = widget().setChart(sourcesChart)
  const sourcesGroup = widgets.group([sourcesWidget])
  const sourcesSection = blocks
    .section('Sources')
    .setDescription(sourcesText)
    .setContent([sourcesGroup])
  const linksChart = charts.barList(linkRows).setFields(linkFields)
  const linksWidget = widget().setChart(linksChart)
  const linksGroup = widgets.group([linksWidget])
  const linksContent = linkRows.length === 0 ? [] : [linksGroup]
  const linksSection = blocks
    .section('Top links')
    .setDescription(linksText)
    .setContent(linksContent)
  const channelsGroup = blocks.group([sourcesSection, linksSection])

  // What the editor sent, and how each one did.
  const sendsTable = blocks
    .table(recentSends)
    .setFields(dashboard.pick('subject', 'sent', 'openRate', 'clickRate', 'bounceRate', 'sentAt'))
    .onRowClick(openNewsletter)
  const sendsPanel = blocks.panel([sendsTable])
  const sendsContent = sends.length === 0 ? [] : [sendsPanel]
  const sendsSection = blocks
    .section('Recent newsletters')
    .setDescription(sendsText)
    .setContent(sendsContent)

  // Compose
  return blocks
    .section('Dashboard')
    .setDescription(`Last ${PERIOD_DAYS} days, compared with the ${PERIOD_DAYS} days before`)
    .setContent([summaryGroup, audienceSection, engagementSection, channelsGroup, sendsSection])
})
