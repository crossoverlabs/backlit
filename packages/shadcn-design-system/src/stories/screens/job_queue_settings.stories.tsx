import * as React from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'

import { Button } from '../../components/ui/button.tsx'
import { Card, CardContent } from '../../components/ui/card.tsx'
import {
  Field,
  FieldActions,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field.tsx'
import { Input } from '../../components/ui/input.tsx'
import {
  PageHeader,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderTitle,
} from '../../components/ui/page_header.tsx'
import {
  Section,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
} from '../../components/ui/section.tsx'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx'
import { Switch } from '../../components/ui/switch.tsx'
import { queueSettings } from './fixtures/job_queue.ts'
import { JobQueueShell } from './job_queue_shell.tsx'

/*
 * Screen 7 of the job queue product: the settings of one queue (P4). Each
 * topic is an annotated section with one panel, and each panel is its own
 * form: it saves only its own fields, and its Save stays disabled until a
 * field of the form changes. An author can also put several panels in one
 * form; this screen uses one form for each panel.
 */

type Values = Record<string, string | boolean>

/** A failure of a field, or null when the value is valid. */
type Check = (values: Values) => Record<string, string | null>

/** A whole number from a field, or NaN when the text is not one. */
function wholeNumber(value: string | boolean | undefined): number {
  return typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : Number.NaN
}

function atLeast(value: string | boolean | undefined, min: number, noun: string): string | null {
  const number = wholeNumber(value)
  if (Number.isNaN(number)) {
    return `Enter the ${noun} as a whole number.`
  }
  return number < min ? `Enter ${min} or more.` : null
}

/**
 * One settings panel as a form. It keeps the saved values and the values in
 * the fields; the form is dirty when they differ. Save is disabled until the
 * form is dirty, and a save with a failed field does nothing.
 */
function SettingsForm({
  saved: initialSaved,
  initial,
  check,
  children,
}: {
  saved: Values
  initial?: Values
  check: Check
  children: (form: {
    values: Values
    errors: Record<string, string | null>
    set: (name: string, value: string | boolean) => void
  }) => React.ReactNode
}) {
  const [saved, setSaved] = React.useState(initialSaved)
  const [values, setValues] = React.useState(initial ?? initialSaved)
  const errors = check(values)
  const dirty = Object.keys(values).some((name) => values[name] !== saved[name])
  const failed = Object.values(errors).some((error) => error !== null)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!failed) {
          setSaved(values)
        }
      }}
    >
      <Card>
        <CardContent>
          {/* The submit belongs to the form, which draws it after its fields. */}
          <FieldGroup>
            {children({
              values,
              errors,
              set: (name, value) => setValues((current) => ({ ...current, [name]: value })),
            })}
            <FieldActions>
              <Button type="submit" disabled={!dirty}>
                Save
              </Button>
            </FieldActions>
          </FieldGroup>
        </CardContent>
      </Card>
    </form>
  )
}

/** A text field for a number, with its failure under it. */
function NumberField({
  name,
  label,
  description,
  form,
  placeholder,
}: {
  name: string
  label: string
  description?: string
  placeholder?: string
  form: {
    values: Values
    errors: Record<string, string | null>
    set: (name: string, value: string | boolean) => void
  }
}) {
  const error = form.errors[name] ?? null
  const value = form.values[name]

  return (
    <Field invalid={error !== null}>
      <FieldLabel>{label}</FieldLabel>
      <Input
        inputMode="numeric"
        value={typeof value === 'string' ? value : ''}
        placeholder={placeholder}
        onChange={(event) => form.set(name, event.target.value)}
      />
      {error === null ? (
        description === undefined ? null : (
          <FieldDescription>{description}</FieldDescription>
        )
      ) : (
        <FieldError match>{error}</FieldError>
      )}
    </Field>
  )
}

type Option = { value: string; label: string }

const periods: Option[] = [
  { value: 'second', label: 'Second' },
  { value: 'minute', label: 'Minute' },
  { value: 'hour', label: 'Hour' },
]

const backoffs: Option[] = [
  { value: 'fixed', label: 'Fixed' },
  { value: 'exponential', label: 'Exponential' },
]

/**
 * A select field. The select gets its options as `items` too, so the
 * trigger shows the label of the value and not the value.
 */
function ChoiceField({
  name,
  label,
  options,
  form,
}: {
  name: string
  label: string
  options: Option[]
  form: {
    values: Values
    set: (name: string, value: string | boolean) => void
  }
}) {
  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <Select
        items={options}
        value={String(form.values[name])}
        onValueChange={(value) => form.set(name, String(value))}
      >
        <SelectTrigger className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Section layout="annotated">
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        <SectionDescription>{description}</SectionDescription>
      </SectionHeader>
      <SectionContent>{children}</SectionContent>
    </Section>
  )
}

/* The values of the panels */

type Settings = {
  processing: Values
  rateLimit: Values
  retries: Values
  retention: Values
}

const toText = (value: number | null) => (value === null ? '' : String(value))

/** The settings of the fixture queue, as the text of the fields. */
const usualSettings: Settings = {
  processing: {
    concurrency: toText(queueSettings.concurrency),
    timeout: toText(queueSettings.timeoutMs / 1000),
    stalledInterval: toText(queueSettings.stalledIntervalMs / 1000),
    maxStalled: toText(queueSettings.maxStalledCount),
  },
  rateLimit: {
    enabled: true,
    max: toText(queueSettings.rateLimit.max),
    per: 'minute',
  },
  retries: {
    attempts: toText(queueSettings.attempts),
    backoff: queueSettings.backoff.type,
    delay: toText(queueSettings.backoff.delayMs / 1000),
  },
  retention: {
    completedAge: toText(queueSettings.removeOnComplete.ageSeconds / 3600),
    completedCount: toText(queueSettings.removeOnComplete.count),
    failedAge: toText(queueSettings.removeOnFail.ageSeconds / 86_400),
    failedCount: toText(queueSettings.removeOnFail.count),
  },
}

/** The defaults of BullMQ, for a queue that nobody has changed. */
const defaultSettings: Settings = {
  processing: { concurrency: '1', timeout: '', stalledInterval: '30', maxStalled: '1' },
  rateLimit: { enabled: false, max: '', per: 'second' },
  retries: { attempts: '1', backoff: 'fixed', delay: '0' },
  retention: { completedAge: '', completedCount: '', failedAge: '', failedCount: '' },
}

const checks: Record<keyof Settings, Check> = {
  processing: (values) => ({
    concurrency: atLeast(values.concurrency, 1, 'concurrency'),
    timeout: values.timeout === '' ? null : atLeast(values.timeout, 1, 'timeout'),
    stalledInterval: atLeast(values.stalledInterval, 1, 'interval'),
    maxStalled: atLeast(values.maxStalled, 0, 'count'),
  }),
  rateLimit: (values) => ({
    max: values.enabled === true ? atLeast(values.max, 1, 'limit') : null,
  }),
  retries: (values) => ({
    attempts: atLeast(values.attempts, 1, 'attempts'),
    delay: atLeast(values.delay, 0, 'delay'),
  }),
  retention: (values) => ({
    completedAge: values.completedAge === '' ? null : atLeast(values.completedAge, 1, 'age'),
    completedCount:
      values.completedCount === '' ? null : atLeast(values.completedCount, 1, 'count'),
    failedAge: values.failedAge === '' ? null : atLeast(values.failedAge, 1, 'age'),
    failedCount: values.failedCount === '' ? null : atLeast(values.failedCount, 1, 'count'),
  }),
}

/* The page */

const noChanges: Partial<Settings> = {}

function SettingsPage({
  queue,
  saved,
  initial = noChanges,
}: {
  queue: string
  saved: Settings
  initial?: Partial<Settings>
}) {
  return (
    <JobQueueShell
      page="queues"
      crumbs={[{ label: 'Queues', href: '#' }, { label: queue, href: '#' }, { label: 'Settings' }]}
    >
      <PageHeader>
        <PageHeaderHeading>
          <PageHeaderTitle>Settings</PageHeaderTitle>
        </PageHeaderHeading>
        <PageHeaderDescription className="break-all">{queue}</PageHeaderDescription>
      </PageHeader>

      <SettingsSection
        title="Processing"
        description="How many jobs run at the same time on each worker, and when a job counts as stuck."
      >
        <SettingsForm
          saved={saved.processing}
          {...(initial.processing === undefined ? {} : { initial: initial.processing })}
          check={checks.processing}
        >
          {(form) => (
            <FieldGroup>
              <NumberField
                name="concurrency"
                label="Concurrency"
                description="Jobs that one worker runs at the same time."
                form={form}
              />
              <NumberField
                name="timeout"
                label="Timeout in seconds"
                description="A job that runs longer fails. Leave it empty for no timeout."
                placeholder="No timeout"
                form={form}
              />
              <div className="grid min-w-0 grid-cols-2 gap-4">
                <NumberField name="stalledInterval" label="Stalled check in seconds" form={form} />
                <NumberField name="maxStalled" label="Stalls before it fails" form={form} />
              </div>
            </FieldGroup>
          )}
        </SettingsForm>
      </SettingsSection>

      <SettingsSection
        title="Rate limit"
        description="The most jobs that all workers of the queue start in a period. Jobs over the limit wait."
      >
        <SettingsForm
          saved={saved.rateLimit}
          {...(initial.rateLimit === undefined ? {} : { initial: initial.rateLimit })}
          check={checks.rateLimit}
        >
          {(form) => (
            <FieldGroup>
              <Field orientation="horizontal">
                <Switch
                  checked={form.values.enabled === true}
                  onCheckedChange={(checked) => form.set('enabled', checked)}
                />
                <FieldLabel>Limit the rate</FieldLabel>
              </Field>
              {form.values.enabled === true ? (
                <div className="grid min-w-0 grid-cols-2 gap-4">
                  <NumberField name="max" label="Jobs" form={form} />
                  <ChoiceField name="per" label="Per" options={periods} form={form} />
                </div>
              ) : null}
            </FieldGroup>
          )}
        </SettingsForm>
      </SettingsSection>

      <SettingsSection
        title="Retries"
        description="How often a failed job runs again, and how long it waits before the next attempt."
      >
        <SettingsForm
          saved={saved.retries}
          {...(initial.retries === undefined ? {} : { initial: initial.retries })}
          check={checks.retries}
        >
          {(form) => (
            <FieldGroup>
              <NumberField
                name="attempts"
                label="Attempts"
                description="The first run counts as one attempt."
                form={form}
              />
              <div className="grid min-w-0 grid-cols-2 gap-4">
                <ChoiceField name="backoff" label="Backoff" options={backoffs} form={form} />
                <NumberField name="delay" label="Delay in seconds" form={form} />
              </div>
            </FieldGroup>
          )}
        </SettingsForm>
      </SettingsSection>

      <SettingsSection
        title="Retention"
        description="How long finished jobs stay in Redis. Leave a field empty to keep jobs with no limit."
      >
        <SettingsForm
          saved={saved.retention}
          {...(initial.retention === undefined ? {} : { initial: initial.retention })}
          check={checks.retention}
        >
          {(form) => (
            <FieldGroup>
              <div className="grid min-w-0 grid-cols-2 gap-4">
                <NumberField
                  name="completedAge"
                  label="Keep completed jobs, hours"
                  placeholder="No limit"
                  form={form}
                />
                <NumberField
                  name="completedCount"
                  label="Keep at most, jobs"
                  placeholder="No limit"
                  form={form}
                />
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-4">
                <NumberField
                  name="failedAge"
                  label="Keep failed jobs, days"
                  placeholder="No limit"
                  form={form}
                />
                <NumberField
                  name="failedCount"
                  label="Keep at most, jobs"
                  placeholder="No limit"
                  form={form}
                />
              </div>
            </FieldGroup>
          )}
        </SettingsForm>
      </SettingsSection>
    </JobQueueShell>
  )
}

const meta = {
  title: 'Screens/Job Queue/Queue Settings',
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** A queue that nobody has changed: the defaults of BullMQ, and every Save is disabled. */
export const FirstRun: Story = {
  render: () => <SettingsPage queue="emails:digest" saved={defaultSettings} />,
}

/** The settings of the webhook queue. Change a field to enable the Save of its panel. */
export const Usual: Story = {
  render: () => <SettingsPage queue={queueSettings.queue} saved={usualSettings} />,
}

/**
 * A long queue name, and two panels with changes that are not saved: the
 * processing panel has two fields that fail, and the rate limit has a new
 * value.
 */
export const Extreme: Story = {
  render: () => (
    <SettingsPage
      queue="imports:shopify-catalog-sync-for-large-merchants-over-50k-skus"
      saved={usualSettings}
      initial={{
        processing: { ...usualSettings.processing, concurrency: '0', timeout: '10 minutes' },
        rateLimit: { enabled: true, max: '120', per: 'hour' },
      }}
    />
  ),
}
