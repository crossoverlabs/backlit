import type { z } from 'zod'
import {
  blocks,
  charts,
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  linkTo,
  submitTo,
  visitTo,
  widget,
  widgets,
  type ViewDefinition,
} from '@backlit/sdk'

import { newsletterStatus } from '../enums/main.ts'
import { repositories, services } from '../container.ts'
import { E_EMAIL_NOT_SENT, E_SENDER_NOT_CONFIGURED } from '../errors.ts'
import { confirmSendSchema, draftSchema, sendTestSchema, uuidSchema } from '../schemas/main.ts'

const newsletters = defineResource('newsletters', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Subject' }),
  fields.text('previewText', { label: 'Preview text' }),
  fields.enum('status', newsletterStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.text('bodyMarkdown', { label: 'Body', format: 'markdown' }),
  fields.date('updatedAt', { label: 'Last edited', displayVariant: 'datetime' }),
  fields.date('sendingStartedAt', { label: 'Send started', displayVariant: 'datetime' }),
  fields.date('sentAt', { label: 'Send finished', displayVariant: 'datetime' }),
])

/** The draft columns of a save. It does not include the values for the preview. */
function draftContent(data: z.output<typeof draftSchema>) {
  return {
    subject: data.subject,
    previewText: data.previewText,
    bodyMarkdown: data.bodyMarkdown,
  }
}

const createDraft = newsletters.action('create', draftSchema, async (ctx) => {
  const draft = await services.newsletters.createDraft(draftContent(ctx.data))
  return ctx.redirectTo(draftEdit, [draft.id]).notify({ text: 'Draft saved.', tone: 'success' })
})

const updateDraft = newsletters.action('update', ['id'], draftSchema, async (ctx) => {
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This draft does not exist.')
  }
  const draft = await services.newsletters.updateDraft(ctx.paramValues.id, draftContent(ctx.data))
  if (!draft) return ctx.fail('This draft no longer exists.')
  return ctx.redirectTo(draftEdit, [draft.id]).notify({ text: 'Draft saved.', tone: 'success' })
})

/** The field of the Send test dialog. It is not a column of a newsletter. */
const testEmail = fields.text('email', { label: 'Send to', format: 'email' })

const sendTest = newsletters.action('send_test', ['id'], sendTestSchema, async (ctx) => {
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This draft does not exist.')
  }
  const draft = await repositories.newsletters.find(ctx.paramValues.id)
  if (!draft || draft.status !== 'draft') return ctx.fail('This draft no longer exists.')
  if (!draft.subject.trim() || !draft.bodyMarkdown.trim()) {
    return ctx.fail('Save a subject and a body before you send a test.')
  }

  try {
    await services.mailer.sendTest({ email: ctx.data.email, draft })
  } catch (error) {
    if (error instanceof E_SENDER_NOT_CONFIGURED) {
      return ctx.fail('Save the Sender settings before you send email.')
    }
    if (error instanceof E_EMAIL_NOT_SENT) {
      console.error(error)
      return ctx.fail('Resend did not accept the email.')
    }
    throw error
  }

  return ctx.notify({ text: `Test email sent to ${ctx.data.email}.`, tone: 'success' })
})

/** Tells the editor which values a send needs, as one sentence. */
function missingMessage(missing: string[]) {
  const values = new Intl.ListFormat('en', { type: 'conjunction' }).format(missing)
  return `Before a send, save ${values}.`
}

const sendNewsletter = newsletters.action('send', ['id'], confirmSendSchema, async (ctx) => {
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This draft does not exist.')
  }

  const result = await services.sends.confirm(ctx.paramValues.id)
  if (result.kind === 'not_draft') return ctx.fail('This draft no longer exists.')
  if (result.kind === 'no_recipients') return ctx.fail('There are no active subscribers.')
  if (result.kind === 'incomplete') {
    return ctx.fail(missingMessage(result.missing))
  }

  return ctx.redirectTo(newsletterList).notify({
    text: `The send to ${result.recipientCount} subscribers started.`,
    tone: 'success',
  })
})

const draftCreate = newsletters.view('create', async (_, view) => {
  view
    .setTitle('New draft')
    // No record yet, so the view's title becomes the last crumb.
    .setBreadcrumb({}, { ancestors: [visitTo(newsletterList, [], { text: 'Newsletters' })] })
  const builder = blocks.form(createDraft)
  builder
    .setContent([
      blocks.panel([builder.fields(newsletters.get('subject'), newsletters.get('previewText'))]),
      blocks.panel([builder.fields(newsletters.get('bodyMarkdown'))]),
    ])
    .withInitialData({
      subject: '',
      previewText: '',
      bodyMarkdown: '',
      emailValues: await repositories.settings.emailValues(),
    })
    .setSubmitAction({ label: 'Save draft' })

  // The form has the structure of the settings pages: the section gives the
  // page title, and the panels are the boxes.
  return blocks.section('New draft').setContent([builder])
})

const draftEdit: ViewDefinition<'newsletters', 'edit', readonly ['id']> = newsletters.view(
  'edit',
  ['id'],
  async (ctx, view) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This draft does not exist.')
    }
    const draft = await repositories.newsletters.find(ctx.paramValues.id)
    if (!draft) return ctx.fail('This draft no longer exists.')
    // A newsletter in a send, or after it, has a read-only page.
    if (draft.status !== 'draft') return ctx.redirectTo(newsletterShow, [draft.id])
    view.setTitle(draft.subject || 'Untitled draft').setBreadcrumb(
      { ...draft, subject: draft.subject || 'Untitled draft' },
      {
        ancestors: [visitTo(newsletterList, [], { text: 'Newsletters' })],
        fields: newsletters.pick('subject', 'status'),
      }
    )
    const [emailValues, settings, review] = await Promise.all([
      repositories.settings.emailValues(),
      repositories.settings.get(),
      services.sends.review(draft.id),
    ])

    const builder = blocks.form(updateDraft)
    builder
      .setContent([
        blocks.panel([builder.fields(newsletters.get('subject'), newsletters.get('previewText'))]),
        blocks.panel([builder.fields(newsletters.get('bodyMarkdown'))]),
      ])
      .withInitialData({ ...draft, emailValues })
      .setSubmitAction({ label: 'Save draft' })

    // The section gives the page title, as on the create page. The Send test
    // action is outside the form, because its dialog has a form of its own,
    // and a form cannot contain a form.
    return blocks
      .section(draft.subject || 'Untitled draft')
      .setContent([builder])
      .setActions([
        submitTo(sendTest, [draft.id], { text: 'Send test', icon: 'paper-plane' })
          .setDialog({
            title: 'Send a test email',
            description: 'The test uses the saved draft. Save your changes first.',
            submitLabel: 'Send test',
          })
          .setFields([testEmail])
          .withInitialData({ email: settings?.teamEmails[0] ?? '' }),
        // The review step. The dialog shows what the editor confirms. While a
        // value is absent, the button is disabled and its tooltip names the value.
        review === null || review.missing.length > 0
          ? submitTo(sendNewsletter, [draft.id], {
              text: 'Send',
              primary: true,
              disabled: true,
              tooltip: missingMessage(review?.missing ?? []),
            })
          : submitTo(sendNewsletter, [draft.id], { text: 'Send', primary: true }).setDialog({
              title: 'Send this newsletter?',
              description:
                `"${review.subject}" goes from ${review.from} to ${review.recipientCount} active ` +
                `${review.recipientCount === 1 ? 'subscriber' : 'subscribers'}. ` +
                'The send uses the saved draft, and you cannot stop it or change the newsletter after this.',
              submitLabel: `Send to ${review.recipientCount}`,
            }),
      ])
  }
)

/** The format of each count in the send progress. */
const deliveryCount = fields.number('count')

/** The format of each rate in the report. `0.42` shows as 42%. */
const deliveryRate = fields.number('rate', { format: 'percent', decimals: 1 })

/** The smallest open rate and the smallest click rate that the report shows as good. */
const GOOD_OPEN_RATE = 0.4
const GOOD_CLICK_RATE = 0.02

/** The tone of a rate in the report: success above its threshold, and danger at or below it. */
function rateTone(value: number, threshold: number) {
  return value > threshold ? 'success' : 'danger'
}

/**
 * The page of a newsletter that is not a draft. It is read-only. The send
 * progress does not refresh by itself, so the editor reloads the page.
 */
const newsletterShow: ViewDefinition<'newsletters', 'show', readonly ['id']> = newsletters.view(
  'show',
  ['id'],
  async (ctx, view) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This newsletter does not exist.')
    }
    const newsletter = await repositories.newsletters.find(ctx.paramValues.id)
    if (!newsletter) return ctx.fail('This newsletter no longer exists.')
    // A draft has an editor and no progress.
    if (newsletter.status === 'draft') return ctx.redirectTo(draftEdit, [newsletter.id])

    const [counts, report, topLinks] = await Promise.all([
      repositories.deliveries.countsByStatus(newsletter.id),
      repositories.deliveries.report(newsletter.id),
      repositories.deliveries.topLinks(newsletter.id),
    ])
    view.setTitle(newsletter.subject).setBreadcrumb(newsletter, {
      ancestors: [visitTo(newsletterList, [], { text: 'Newsletters' })],
      fields: newsletters.pick('subject', 'status'),
    })

    // The send progress. Each delivery has one status, so the three parts
    // add up to the recipients.
    const progress = {
      sent: counts.sent + counts.delivered + counts.complained,
      queued: counts.queued,
      bounced: counts.bounced + counts.failed,
    }

    return (
      blocks
        .section(newsletter.subject || 'Untitled draft')
        // Each part of the report is a section: the section gives the heading and
        // the space, and the widget or the panel is the box.
        .setContent([
          blocks.section('Delivery').setContent([
            widgets.group([
              widget().setChart(
                charts
                  .categoryBar(progress)
                  .setFields({
                    values: [
                      fields.number('sent', { label: 'Sent', format: 'integer' }),
                      fields.number('queued', { label: 'Queued', format: 'integer' }),
                      fields.number('bounced', { label: 'Bounced or failed', format: 'integer' }),
                    ],
                  })
                  .setOptions({ showLabels: false })
              ),
            ]),
          ]),
          // The report. The open rate and the click rate are shares of the
          // delivered emails, and the bounce rate is a share of the sent emails.
          widgets.group([
            widget()
              .setTitle('Delivered')
              .setStat({
                value: report.delivered,
                field: deliveryCount,
                description: `of ${countFormat.format(report.sent)} sent`,
              }),
            widget()
              .setTitle('Open rate')
              .setStat({
                value: report.openRate,
                field: deliveryRate,
                tone: rateTone(report.openRate, GOOD_OPEN_RATE),
                description: `${countFormat.format(report.opened)} opened`,
              }),
            widget()
              .setTitle('Click rate')
              .setStat({
                value: report.clickRate,
                field: deliveryRate,
                tone: rateTone(report.clickRate, GOOD_CLICK_RATE),
                description: `${countFormat.format(report.clicked)} clicked`,
              }),
            widget()
              .setTitle('Bounce rate')
              .setStat({
                value: report.bounceRate,
                field: deliveryRate,
                // A bounce is always a loss, thus the tone does not depend on the value.
                tone: 'danger',
                description: `${countFormat.format(report.bounced)} bounced, ${countFormat.format(report.complained)} complained`,
              }),
          ]),
          // A newsletter with no link, or with no click yet, has no chart to show.
          ...(topLinks.length === 0 ? [] : [topLinksSection(topLinks)]),
          blocks
            .section('Details')
            .setContent([
              blocks.panel([
                blocks
                  .datalist(newsletter)
                  .setFields(
                    newsletters.pick(
                      'subject',
                      'previewText',
                      'status',
                      'sendingStartedAt',
                      'sentAt'
                    )
                  ),
              ]),
            ]),
          blocks
            .section('Email')
            .setContent([
              blocks.panel([
                blocks.datalist(newsletter).setFields(newsletters.pick('bodyMarkdown')),
              ]),
            ]),
        ])
    )
  }
)

/** The format of a count in a sentence, for example "4,516". */
const countFormat = new Intl.NumberFormat('en-GB')

/** The links of a newsletter that got the most clicks, as a bar list. */
function topLinksSection(topLinks: { url: string; clicks: number; recipients: number }[]) {
  // The bar shows the link without its protocol, as the design does.
  const rows = topLinks.map((link) => ({ ...link, url: link.url.replace(/^https?:\/\//, '') }))
  return blocks.section('Top links').setContent([
    widgets.group([
      widget().setChart(
        charts.barList(rows).setFields({
          label: fields.text('url', { label: 'Link' }),
          value: fields.number('clicks', { label: 'Clicks', format: 'integer' }),
        })
      ),
    ]),
  ])
}

/** The date in a list row. The row shows the day only. */
const listDate = fields.date('updatedAt', { label: 'Last edited', displayVariant: 'date' })

/** The format of the edit time on the draft card, for example "18 Sept 2026, 11:11 am". */
const editedFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** The card of the newest draft. The panel has no content: its header is the card. */
function draftCard(draft: { id: string; subject: string; updatedAt: Date }) {
  return blocks
    .panel([])
    .setTitle(draft.subject || 'Untitled draft')
    .setBadge('Draft', { tone: 'warning' })
    .setDescription(`Edited ${editedFormat.format(draft.updatedAt)}`)
    .setActions([visitTo(draftEdit, [draft.id], { text: 'Continue writing' })])
}

const listFilters = defineFilters([filters.text('search').setLabel('Search')])
const statusFilters = defineFilters([
  filters.select('status', newsletterStatus.options).setLabel('Status'),
])
const listPaginator = definePaginator({ perPage: 25 })

const newsletterList: ViewDefinition<
  'newsletters',
  'list',
  readonly [],
  { filters: typeof listFilters; status: typeof statusFilters; paginator: typeof listPaginator }
> = newsletters.view(
  'list',
  { filters: listFilters, status: statusFilters, paginator: listPaginator },
  async (ctx, view) => {
    view.setTitle('Newsletters')

    const { filters, status, paginator } = ctx.parse(view)
    const applied = filters.values
    const selected = status.values
    const [{ rows, total }, counts, drafts] = await Promise.all([
      repositories.newsletters.list({
        ...(selected.status === undefined ? {} : { status: selected.status }),
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...paginator.values,
      }),
      repositories.newsletters.countsByStatus({
        ...(applied.search === undefined ? {} : { search: applied.search }),
      }),
      repositories.newsletters.list({ status: 'draft', page: 1, perPage: 1 }),
    ])
    const draft = drafts.rows[0]

    return blocks
      .section('Newsletters')
      .setContent([
        // The newest draft is above the list, so the editor can continue it.
        ...(draft === undefined ? [] : [draftCard(draft)]),
        // The tabs are on the page and the panel is the box of the rows. The
        // untitled section keeps the two close together.
        blocks.section().setContent([
          blocks.segments(view.state.status, { counts }),
          blocks.panel([
            // Few newsletters exist, and each has a long text. A list row shows
            // the text better than a table column.
            blocks
              .list(
                rows.map((row) => ({
                  ...row,
                  subject: row.subject || 'Untitled draft',
                  previewText: row.previewText || 'No preview text',
                }))
              )
              .setFields({
                title: newsletters.pick('subject'),
                description: newsletters.pick('previewText'),
                trailing: [newsletters.get('status'), listDate],
              })
              .setPaginator(view.state.paginator, { total })
              // The page of a draft redirects to its editor, so one link serves
              // each status, and a row needs no Edit action.
              .onRowClick(
                linkTo(
                  () => newsletterShow,
                  (row) => [row.id]
                )
              ),
          ]),
        ]),
      ])
      .setActions([visitTo(draftCreate, [], { text: 'New draft', icon: 'add', primary: true })])
      .setFilters(view.state.filters)
  }
)

// The dashboard links a newsletter to its page.
export { newsletterShow }

export default newsletters
