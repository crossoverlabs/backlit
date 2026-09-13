import { z } from 'zod'
import {
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  form,
  panel,
  table,
  visitTo,
  type ViewDefinition,
} from '@backlit/sdk'

import { repositories } from '../container.ts'
import { subscriberStatus } from '../enums/main.ts'

const subscribers = defineResource('subscribers', [
  fields.text('id', { label: 'ID' }),
  fields.text('email', { label: 'Email', format: 'email' }),
  fields.text('name', { label: 'Name' }),
  fields.enum('status', subscriberStatus.options, { label: 'Status', displayVariant: 'badge' }),
  fields.date('createdAt', { label: 'Added', displayVariant: 'datetime' }),
  fields.date('subscribedAt', { label: 'Subscribed', displayVariant: 'datetime' }),
])

const listFilters = defineFilters([
  filters.text('search').setLabel('Search'),
  filters.select('status', subscriberStatus.options).setLabel('Status'),
])
const listPaginator = definePaginator({ perPage: 25 })

const createSubscriber = subscribers.action(
  'create',
  z.object({
    email: z.string().trim().pipe(z.email()),
    name: z.string().trim().nullish(),
    status: z.enum(subscriberStatus.values).default('pending'),
  }),
  async (ctx) => {
    const subscriber = await repositories.subscribers.create({
      email: ctx.data.email,
      name: ctx.data.name || null,
      status: ctx.data.status,
    })
    if (!subscriber) ctx.fail('A subscriber with this email already exists.')
    return ctx.redirectTo(subscriberList).notify({ text: 'Subscriber added.', tone: 'success' })
  }
)

const subscriberCreate = subscribers.view('create', (_, view) => {
  view
    .setTitle('Add subscriber')
    .setDescription('Choose the subscriber status. No email is sent when you add them.')
  const builder = form(createSubscriber)
  return builder
    .setContent([
      panel([
        builder.fields(
          subscribers.get('email'),
          subscribers.get('name'),
          subscribers.get('status')
        ),
      ])
        .setTitle('Subscriber details')
        .setActions([visitTo(subscriberList, [], { text: 'Back to subscribers' })]),
    ])
    .withInitialData({ status: 'pending' })
    .setSubmitAction({ label: 'Add subscriber' })
})

const subscriberList: ViewDefinition<
  'subscribers',
  'list',
  readonly [],
  { filters: typeof listFilters; paginator: typeof listPaginator }
> = subscribers.view(
  'list',
  { filters: listFilters, paginator: listPaginator },
  async (ctx, view) => {
    view.setTitle('Subscribers').setDescription('Manage the people who receive your newsletter.')
    const { filters: applied, paginator } = ctx.parse(view)
    const { rows, total } = await repositories.subscribers.list({
      ...(applied.search === undefined ? {} : { search: applied.search }),
      ...(applied.status === undefined ? {} : { status: applied.status }),
      ...paginator,
    })
    return panel([
      table(rows)
        .setFields(subscribers.pick('email', 'name', 'status', 'createdAt', 'subscribedAt'))
        .setPaginator(view.state.paginator, { total }),
    ])
      .setTitle('Subscribers', { icon: 'customers' })
      .setDescription(`${total} ${total === 1 ? 'subscriber' : 'subscribers'}`)
      .setFilters(view.state.filters)
      .setActions([visitTo(subscriberCreate, [], { text: 'Add subscriber' })])
  }
)

export default subscribers
