import type { Meta, StoryObj } from '@storybook/react-vite'

import { Card, CardContent } from '../components/ui/card.tsx'
import { Grid } from '../components/ui/grid.tsx'
import { LineChart } from '../components/ui/line_chart.tsx'
import { SparkAreaChart } from '../components/ui/spark_chart.tsx'
import {
  Widget,
  WidgetChange,
  WidgetChart,
  WidgetFootnote,
  WidgetLabel,
  WidgetMeasure,
  WidgetValue,
} from '../components/ui/widget.tsx'
import { overviewTotals, throughputByHour } from './screens/fixtures/job_queue.ts'
import { newsletterTotals } from './screens/fixtures/newsletter.ts'

const number = new Intl.NumberFormat('en-US')
const hourly = throughputByHour.map((point) => ({
  hour: new Date(point.hour).toISOString().slice(11, 16),
  completed: point.completed,
  failed: point.failed,
}))

function percentChange(value: number, prior: number): string {
  const change = ((value - prior) / prior) * 100
  return `${change >= 0 ? '↑' : '↓'} ${Math.abs(change).toFixed(1)}%`
}

function QueueMetrics() {
  return (
    <Grid>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel description="Jobs that finished without an error in the last 24 hours.">
              Completed
            </WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{number.format(overviewTotals.completed24h)}</WidgetValue>
              <WidgetChange tone="good">
                {percentChange(overviewTotals.completed24h, overviewTotals.completedPrior24h)}
              </WidgetChange>
              <SparkAreaChart data={hourly} index="hour" categories={['completed']} fill="none" />
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel description="Jobs that used all their attempts in the last 24 hours.">
              Failed
            </WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{number.format(overviewTotals.failed24h)}</WidgetValue>
              <WidgetChange tone="bad">
                {percentChange(overviewTotals.failed24h, overviewTotals.failedPrior24h)}
              </WidgetChange>
              <SparkAreaChart data={hourly} index="hour" categories={['failed']} fill="none" />
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel>Waiting now</WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{number.format(overviewTotals.waitingNow)}</WidgetValue>
              <WidgetChange>No earlier value</WidgetChange>
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel>Workers online</WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{overviewTotals.workersOnline}</WidgetValue>
              <WidgetChange tone="bad">
                {percentChange(overviewTotals.workersOnline, overviewTotals.workersPrior)}
              </WidgetChange>
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
    </Grid>
  )
}

const meta = {
  title: 'UI/Widget',
  component: Widget,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Widget>

export default meta
type Story = StoryObj<typeof meta>

/**
 * Four metrics of a job queue, each in a card, in a grid. A rise in failed
 * jobs is bad, so its change is in the bad tone. "Waiting now" has no earlier
 * value.
 */
export const Metrics: Story = {
  render: () => <QueueMetrics />,
}

/** A chart widget. The value is larger, and the chart is below it. */
export const Chart: Story = {
  render: () => (
    <div className="max-w-3xl">
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel description="Jobs that finished without an error, for each hour.">
              Jobs completed
            </WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{number.format(overviewTotals.completed24h)}</WidgetValue>
              <WidgetChange tone="good">
                {percentChange(overviewTotals.completed24h, overviewTotals.completedPrior24h)}
              </WidgetChange>
            </WidgetMeasure>
            <WidgetChart>
              <LineChart
                className="h-48"
                data={hourly}
                index="hour"
                categories={['completed']}
                valueFormatter={(value) => number.format(value)}
                showLegend={false}
              />
            </WidgetChart>
            <WidgetFootnote>Last 24 hours, all queues.</WidgetFootnote>
          </Widget>
        </CardContent>
      </Card>
    </div>
  ),
}

/** Three metrics of a newsletter. The rates change in points, not in percent. */
export const Newsletter: Story = {
  render: () => (
    <Grid>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel>Active subscribers</WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{number.format(newsletterTotals.activeSubscribers)}</WidgetValue>
              <WidgetChange tone="good">
                {percentChange(
                  newsletterTotals.activeSubscribers,
                  newsletterTotals.activeSubscribersPrior
                )}
              </WidgetChange>
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel description="Opens divided by delivered emails.">Open rate</WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{Math.round(newsletterTotals.openRate * 100)}%</WidgetValue>
              <WidgetChange tone="good">↑ 7 pts</WidgetChange>
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <Widget>
            <WidgetLabel description="Clicks divided by delivered emails.">Click rate</WidgetLabel>
            <WidgetMeasure>
              <WidgetValue>{(newsletterTotals.clickRate * 100).toFixed(1)}%</WidgetValue>
              <WidgetChange tone="good">↑ 4.0 pts</WidgetChange>
            </WidgetMeasure>
          </Widget>
        </CardContent>
      </Card>
    </Grid>
  ),
}
