import { defineFilters, definePaginator, defineResource, fields, filters } from '@backlit/sdk'

import { newsletterStatus } from '../../enums/main.ts'

export const newsletters = defineResource('newsletters', [
  fields.text('id', { label: 'ID' }),
  fields.text('subject', { label: 'Subject' }),
  fields.text('previewText', { label: 'Preview text' }),
  fields.enum('status', newsletterStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.text('bodyMarkdown', { label: 'Body', format: 'markdown' }),
  fields.date('updatedAt', { label: 'Last edited', displayVariant: 'datetime' }),
  fields.date('sendingStartedAt', { label: 'Send started', displayVariant: 'datetime' }),
  fields.date('sentAt', { label: 'Send finished', displayVariant: 'datetime' }),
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
