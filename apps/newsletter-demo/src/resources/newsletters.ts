import type { z } from 'zod'
import {
  datalist,
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  form,
  linkTo,
  panel,
  section,
  segments,
  submitTo,
  table,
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
  const builder = form(createDraft)
  return builder
    .setContent([
      panel([
        builder.fields(
          newsletters.get('subject'),
          newsletters.get('previewText'),
          newsletters.get('bodyMarkdown')
        ),
      ]).setTitle('Newsletter draft'),
    ])
    .withInitialData({
      subject: '',
      previewText: '',
      bodyMarkdown: '',
      emailValues: await repositories.settings.emailValues(),
    })
    .setSubmitAction({ label: 'Save draft' })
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

    const builder = form(updateDraft)
    builder
      .setContent([
        panel([
          builder.fields(newsletters.get('subject'), newsletters.get('previewText')),
        ]).setTitle('Basic details'),
        panel([builder.fields(newsletters.get('bodyMarkdown'))]).setTitle('Content'),
      ])
      .withInitialData({ ...draft, emailValues })
      .setSubmitAction({ label: 'Save draft' })

    // The Send test action is outside the form, because its dialog has a form
    // of its own, and a form cannot contain a form.
    return section()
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

    const counts = await repositories.deliveries.countsByStatus(newsletter.id)
    view.setTitle(newsletter.subject).setBreadcrumb(newsletter, {
      ancestors: [visitTo(newsletterList, [], { text: 'Newsletters' })],
      fields: newsletters.pick('subject', 'status'),
    })

    const stat = (title: string, value: number) =>
      widget().setTitle(title).setStat({ value, field: deliveryCount })

    return section().setContent([
      widgets.group([
        stat('Recipients', newsletter.recipientCount ?? counts.all),
        stat('Queued', counts.queued),
        stat('Sent', counts.sent + counts.delivered + counts.complained),
        stat('Bounced or failed', counts.bounced + counts.failed),
      ]),
      panel([
        datalist(newsletter).setFields(
          newsletters.pick('subject', 'previewText', 'status', 'sendingStartedAt', 'sentAt')
        ),
      ]).setTitle('Details'),
      panel([datalist(newsletter).setFields(newsletters.pick('bodyMarkdown'))]).setTitle('Content'),
    ])
  }
)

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

    const { filters: applied, status: selected, paginator } = ctx.parse(view)
    const [{ rows, total }, counts] = await Promise.all([
      repositories.newsletters.list({
        ...(selected.status === undefined ? {} : { status: selected.status }),
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...paginator,
      }),
      repositories.newsletters.countsByStatus({
        ...(applied.search === undefined ? {} : { search: applied.search }),
      }),
    ])
    return section('Newsletters')
      .setContent([
        panel([
          segments(view.state.status, { counts }),
          table(rows.map((row) => ({ ...row, subject: row.subject || 'Untitled draft' })))
            .setFields(newsletters.pick('subject', 'previewText', 'status', 'updatedAt'))
            .setPaginator(view.state.paginator, { total })
            // The page of a draft redirects to its editor, so one link serves
            // each status.
            .onRowClick(
              linkTo(
                () => newsletterShow,
                (row) => [row.id]
              )
            )
            // A newsletter that is not a draft is read-only.
            .setRowActions([
              visitTo(
                draftEdit,
                (row) => [row.id],
                (row) => ({ text: 'Edit', skip: row.status !== 'draft' })
              ),
            ]),
        ]),
      ])
      .setActions([visitTo(draftCreate, [], { text: 'New draft', icon: 'add', primary: true })])
      .setFilters(view.state.filters)
  }
)

export default newsletters
