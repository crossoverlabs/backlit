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
  section,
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
    view.setTitle(draft.subject || 'Untitled draft').setBreadcrumb(
      { ...draft, subject: draft.subject || 'Untitled draft' },
      {
        ancestors: [visitTo(newsletterList, [], { text: 'Newsletters' })],
        fields: newsletters.pick('subject', 'status'),
      }
    )
    const builder = form(updateDraft)
    return builder
      .setContent([
        panel([
          builder.fields(newsletters.get('subject'), newsletters.get('previewText')),
        ]).setTitle('Basic details'),
        panel([builder.fields(newsletters.get('bodyMarkdown'))]).setTitle('Content'),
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
            .onRowClick(
              linkTo(
                () => draftEdit,
                (row) => [row.id]
              )
            )
            .setRowActions([visitTo(draftEdit, (row) => [row.id], { text: 'Edit' })]),
        ]),
      ])
      .setActions([visitTo(draftCreate, [], { text: 'New draft', icon: 'add', primary: true })])
      .setFilters(view.state.filters)
  }
)

export default newsletters
