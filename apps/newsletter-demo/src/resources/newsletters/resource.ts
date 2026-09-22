import { defineFilters, definePaginator, defineResource, fields, filters } from '@backlit/sdk'

import { rate } from '../../presenters.ts'
import { newsletterLinks } from './links.ts'
import { newsletterStatus } from '../../enums/main.ts'

export const newsletters = defineResource('newsletters', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Subject' }),
  fields.text('previewText', { label: 'Preview text' }),
  fields.enum('status', newsletterStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.text('bodyMarkdown', { label: 'Body', format: 'markdown' }),
  // A list row shows the day, which is all the editor needs to pick a draft.
  fields.date('updatedAt', { label: 'Last edited', displayVariant: 'date' }),
  fields.date('sendingStartedAt', { label: 'Send started', displayVariant: 'datetime' }),
  fields.date('sentAt', { label: 'Send finished', displayVariant: 'datetime' }),

  // The clicked links of this newsletter. They cannot be read or written on
  // their own, and the relation is what says a link belongs to a newsletter.
  fields.has('links', () => newsletterLinks, { label: 'Top links', display: 'url' }),

  // Not columns of a newsletter. The send progress, the report, and the field
  // of the Send test dialog.
  fields.number('sent', { label: 'Sent', format: 'integer' }),
  fields.number('queued', { label: 'Queued', format: 'integer' }),
  fields.number('bounced', { label: 'Bounced or failed', format: 'integer' }),
  // One count and one rate format each number of the report. A stat widget
  // shows its own title, thus the label of its field is never read.
  fields.number('count'),
  rate('rate'),
  fields.text('email', { label: 'Send to', format: 'email' }),
])

/** The query of the list, as the repository takes it. Each atom adds its keys. */
type ListQuery = { search?: string; status?: (typeof newsletterStatus.values)[number] }

export const listFilters = defineFilters(
  [filters.text('search').setLabel('Search')],
  (values, query: ListQuery) =>
    values.search === undefined ? query : { ...query, search: values.search }
)

export const statusFilters = defineFilters(
  [filters.select('status', newsletterStatus.options).setLabel('Status')],
  (values, query: ListQuery) =>
    values.status === undefined ? query : { ...query, status: values.status }
)

export const listPaginator = definePaginator({ perPage: 25 }, (page, query: ListQuery) => ({
  ...query,
  ...page,
}))
