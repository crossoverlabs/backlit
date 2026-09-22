import type { z } from 'zod'
import { blocks, charts, fields, linkTo, submitTo, visitTo, widget, widgets } from '@backlit/sdk'

import { listFilters, listPaginator, newsletters, statusFilters } from './resource.ts'
import { createDraft, missingMessage, sendNewsletter, sendTest, updateDraft } from './actions.ts'
import { repositories, services } from '../../container.ts'
import { draftSchema, uuidSchema } from '../../schemas.ts'
import {
  countFormat,
  editedFormat,
  GOOD_CLICK_RATE,
  GOOD_OPEN_RATE,
  newsletterTitle,
  rate,
  rateTone,
  stripProtocol,
} from '../../presenters.ts'

/** The breadcrumb of a newsletter page: the list, then the record by its subject and status. */
function crumbs() {
  return {
    ancestors: [visitTo(newsletterList, [], { text: 'Newsletters' })],
    fields: newsletters.pick('subject', 'status'),
  }
}

/**
 * The draft editor: the subject and the preview text in one box, and the body
 * in another. The create page and the edit page show the same form.
 */
function draftForm(
  action: typeof createDraft | typeof updateDraft,
  initial: z.input<typeof draftSchema>
) {
  const builder = blocks.form(action)
  return builder
    .setContent([
      blocks.panel([builder.fields(newsletters.get('subject'), newsletters.get('previewText'))]),
      blocks.panel([builder.fields(newsletters.get('bodyMarkdown'))]),
    ])
    .withInitialData(initial)
    .setSubmitAction({ label: 'Save draft' })
}

const draftCreate = newsletters.view('create').use(async (_, view) => {
  // No record yet, so the view's title becomes the last crumb.
  view.setTitle('New draft').setBreadcrumb({}, { ancestors: crumbs().ancestors })
  const emailValues = await repositories.settings.emailValues()

  // The form has the structure of the settings pages: the section gives the
  // page title, and the panels are the boxes.
  return blocks
    .section('New draft')
    .setContent([
      draftForm(createDraft, { subject: '', previewText: '', bodyMarkdown: '', emailValues }),
    ])
})

/** The field of the Send test dialog. It is not a column of a newsletter. */
const testEmail = fields.text('email', { label: 'Send to', format: 'email' })

export const draftEdit = newsletters.view('edit', ['id']).use(async (ctx, view) => {
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This draft does not exist.')
  }
  const draft = await repositories.newsletters.find(ctx.paramValues.id)
  if (!draft) return ctx.fail('This draft no longer exists.')
  // A newsletter in a send, or after it, has a read-only page.
  if (draft.status !== 'draft') return ctx.redirectTo(newsletterShow, [draft.id])
  view
    .setTitle(newsletterTitle(draft))
    .setBreadcrumb({ ...draft, subject: newsletterTitle(draft) }, crumbs())
  const [emailValues, settings, review] = await Promise.all([
    repositories.settings.emailValues(),
    repositories.settings.get(),
    services.sends.review(draft.id),
  ])

  // The section gives the page title, as on the create page. The Send test
  // action is outside the form, because its dialog has a form of its own,
  // and a form cannot contain a form.
  return blocks
    .section(newsletterTitle(draft))
    .setContent([draftForm(updateDraft, { ...draft, emailValues })])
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
})

/** The format of each count in the send progress. */
const deliveryCount = fields.number('count')

/** The format of each rate in the report. */
const deliveryRate = rate('rate')

/** The links of a newsletter that got the most clicks, as a bar list. */
function topLinksSection(topLinks: { url: string; clicks: number; recipients: number }[]) {
  // The bar shows the link without its protocol, as the design does.
  const rows = topLinks.map((link) => ({ ...link, url: stripProtocol(link.url) }))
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

/**
 * The page of a newsletter that is not a draft. It is read-only. The send
 * progress does not refresh by itself, so the editor reloads the page.
 */
export const newsletterShow = newsletters.view('show', ['id']).use(async (ctx, view) => {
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
  view.setTitle(newsletter.subject).setBreadcrumb(newsletter, crumbs())

  // The send progress. Each delivery has one status, so the three parts
  // add up to the recipients.
  const progress = {
    sent: counts.sent + counts.delivered + counts.complained,
    queued: counts.queued,
    bounced: counts.bounced + counts.failed,
  }

  return (
    blocks
      .section(newsletterTitle(newsletter))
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
                  newsletters.pick('subject', 'previewText', 'status', 'sendingStartedAt', 'sentAt')
                ),
            ]),
          ]),
        blocks
          .section('Email')
          .setContent([
            blocks.panel([blocks.datalist(newsletter).setFields(newsletters.pick('bodyMarkdown'))]),
          ]),
      ])
  )
})

/** The date in a list row. The row shows the day only. */
const listDate = fields.date('updatedAt', { label: 'Last edited', displayVariant: 'date' })

/** The card of the newest draft. The panel has no content: its header is the card. */
function draftCard(draft: { id: string; subject: string; updatedAt: Date }) {
  return blocks
    .panel([])
    .setTitle(newsletterTitle(draft))
    .setBadge('Draft', { tone: 'warning' })
    .setDescription(`Edited ${editedFormat.format(draft.updatedAt)}`)
    .setActions([visitTo(draftEdit, [draft.id], { text: 'Continue writing' })])
}

export const newsletterList = newsletters
  .view('list', { filters: listFilters, status: statusFilters, paginator: listPaginator })
  .use(async (ctx, view) => {
    view.setTitle('Newsletters')

    const { filters, status, paginator } = ctx.parse(view)
    // The segment counts leave the selected status out, so a segment shows
    // what it would hold if it were picked.
    const searched = filters.apply({})
    const [{ rows, total }, counts, drafts] = await Promise.all([
      repositories.newsletters.list(paginator.apply(status.apply(searched))),
      repositories.newsletters.countsByStatus(searched),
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
                  subject: newsletterTitle(row),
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
              .onRowClick(linkTo(newsletterShow, (row) => [row.id])),
          ]),
        ]),
      ])
      .setActions([visitTo(draftCreate, [], { text: 'New draft', icon: 'add', primary: true })])
      .setFilters(view.state.filters)
  })
