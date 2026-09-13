import { z } from 'zod'
import {
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  form,
  linkTo,
  panel,
  segments,
  table,
  visitTo,
  type ViewDefinition,
} from '@backlit/sdk'

import { repositories, services } from '../container.ts'
import { newsletterStatus } from '../enums/main.ts'

const newsletters = defineResource('newsletters', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Subject' }),
  fields.text('previewText', { label: 'Preview text' }),
  fields.enum('status', newsletterStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.text('bodyMarkdown', { label: 'Body', format: 'markdown' }),
  fields.date('updatedAt', { label: 'Last edited', displayVariant: 'datetime' }),
])

// Drafts can be incomplete. Preserve Markdown whitespace when saving.
const draftInput = z.object({
  subject: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ''),
  previewText: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ''),
  bodyMarkdown: z
    .string()
    .nullish()
    .transform((value) => value ?? ''),
})

const createDraft = newsletters.action('create', draftInput, async (ctx) => {
  const draft = await services.newsletters.createDraft(ctx.data)
  return ctx.redirectTo(draftEdit, [draft.id]).notify({ text: 'Draft saved.', tone: 'success' })
})

const updateDraft = newsletters.action('update', ['id'], draftInput, async (ctx) => {
  if (!z.uuid().safeParse(ctx.paramValues.id).success) return ctx.fail('This draft does not exist.')
  const draft = await services.newsletters.updateDraft(ctx.paramValues.id, ctx.data)
  if (!draft) return ctx.fail('This draft no longer exists.')
  return ctx.redirectTo(draftEdit, [draft.id]).notify({ text: 'Draft saved.', tone: 'success' })
})

const draftCreate = newsletters.view('create', (_, view) => {
  view.setTitle('New draft').setDescription('Write your newsletter. You can save unfinished work.')
  const builder = form(createDraft)
  return builder
    .setContent([
      panel([
        builder.fields(
          newsletters.get('subject'),
          newsletters.get('previewText'),
          newsletters.get('bodyMarkdown')
        ),
      ])
        .setTitle('Newsletter draft')
        .setActions([visitTo(newsletterList, [], { text: 'Back to newsletters' })]),
    ])
    .withInitialData({ subject: '', previewText: '', bodyMarkdown: '' })
    .setSubmitAction({ label: 'Save draft' })
})

const draftEdit: ViewDefinition<'newsletters', 'edit', readonly ['id']> = newsletters.view(
  'edit',
  ['id'],
  async (ctx, view) => {
    if (!z.uuid().safeParse(ctx.paramValues.id).success)
      return ctx.fail('This draft does not exist.')
    const draft = await repositories.newsletters.find(ctx.paramValues.id)
    if (!draft || draft.status !== 'draft') return ctx.fail('This draft no longer exists.')
    view
      .setTitle(draft.subject || 'Untitled draft')
      .setDescription('Edit your newsletter and save your changes.')
    const builder = form(updateDraft)
    return builder
      .setContent([
        panel([
          builder.fields(
            newsletters.get('subject'),
            newsletters.get('previewText'),
            newsletters.get('bodyMarkdown')
          ),
        ])
          .setTitle('Newsletter draft')
          .setActions([visitTo(newsletterList, [], { text: 'Back to newsletters' })]),
      ])
      .withInitialData(draft)
      .setSubmitAction({ label: 'Save draft' })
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
    view.setTitle('Newsletters').setDescription('View your newsletters by status.')
    const { filters: applied, status: selected, paginator } = ctx.parse(view)
    const { rows, total } = await repositories.newsletters.list({
      ...(selected.status === undefined ? {} : { status: selected.status }),
      ...(applied.search === undefined ? {} : { search: applied.search }),
      ...paginator,
    })
    return panel([
      segments(view.state.status),
      table(rows.map((row) => ({ ...row, subject: row.subject || 'Untitled draft' })))
        .setFields(newsletters.pick('subject', 'previewText', 'status', 'updatedAt'))
        .setPaginator(view.state.paginator, { total })
        .onRowClick(
          linkTo(
            () => draftEdit,
            (row) => [row.id]
          )
        )
        .setRowActions([visitTo(draftEdit, (row) => [row.id], { text: 'Edit' })]),
    ])
      .setTitle('Newsletters')
      .setDescription(`${total} ${total === 1 ? 'newsletter' : 'newsletters'}`)
      .setFilters(view.state.filters)
      .setActions([visitTo(draftCreate, [], { text: 'New draft' })])
  }
)

export default newsletters
