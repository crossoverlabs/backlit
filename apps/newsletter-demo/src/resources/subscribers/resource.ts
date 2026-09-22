import { defineFilters, definePaginator, defineResource, fields, filters } from '@backlit/sdk'

import { subscriberStatus } from '../../enums/main.ts'

export const subscribers = defineResource('subscribers', [
  fields.text('id', { label: 'ID' }),
  fields.text('email', { label: 'Email', format: 'email' }),
  fields.text('name', { label: 'Name' }),
  fields.enum('status', subscriberStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.date('createdAt', { label: 'Added', displayVariant: 'datetime' }),
  fields.date('subscribedAt', { label: 'Subscribed', displayVariant: 'datetime' }),
])

/**
 * The name and the email in one column of the list. It reads the resource,
 * thus it cannot be in the array ([[0197]]).
 */
export const userColumn = fields.group('user', subscribers.pick('name', 'email'), {
  label: 'User',
})

/** The query of the list, as the repository takes it. Each atom adds its keys. */
type ListQuery = { search?: string; status?: (typeof subscriberStatus.values)[number] }

export const listFilters = defineFilters(
  [filters.text('search').setLabel('Search')],
  (values, query: ListQuery) =>
    values.search === undefined ? query : { ...query, search: values.search }
)

export const statusFilters = defineFilters(
  [filters.select('status', subscriberStatus.options).setLabel('Status')],
  (values, query: ListQuery) =>
    values.status === undefined ? query : { ...query, status: values.status }
)

export const listPaginator = definePaginator({ perPage: 25 }, (page, query: ListQuery) => ({
  ...query,
  ...page,
}))
