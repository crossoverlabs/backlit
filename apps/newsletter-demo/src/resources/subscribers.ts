import { z } from 'zod'
import {
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  form,
  panel,
  section,
  segments,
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

const listFilters = defineFilters([filters.text('search').setLabel('Search')])
const statusFilters = defineFilters([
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
    if (!subscriber) {
      return ctx.fail('A subscriber with this email already exists.')
    }
    return ctx.redirectTo(subscriberList).notify({ text: 'Subscriber added.', tone: 'success' })
  }
)

const updateSubscriber = subscribers.action(
  'update',
  ['id'],
  z.object({
    email: z.string().trim().pipe(z.email()),
    name: z.string().trim().nullish(),
    status: z.enum(subscriberStatus.values),
  }),
  async (ctx) => {
    if (!z.uuid().safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This subscriber does not exist.')
    }

    const result = await repositories.subscribers.update(ctx.paramValues.id, {
      email: ctx.data.email,
      name: ctx.data.name || null,
      status: ctx.data.status,
    })

    if (result.kind === 'missing') {
      return ctx.fail('This subscriber no longer exists.')
    }
    if (result.kind === 'duplicate') {
      return ctx.fail('Another subscriber already uses this email.')
    }

    return ctx.redirectTo(subscriberList).notify({ text: 'Subscriber saved.', tone: 'success' })
  }
)

const subscriberEdit: ViewDefinition<'subscribers', 'edit', readonly ['id']> = subscribers.view(
  'edit',
  ['id'],
  async (ctx, view) => {
    if (!z.uuid().safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This subscriber does not exist.')
    }

    const subscriber = await repositories.subscribers.find(ctx.paramValues.id)
    if (!subscriber) {
      return ctx.fail('This subscriber no longer exists.')
    }

    view.setTitle(subscriber.name || subscriber.email)
    const builder = form(updateSubscriber)
    return builder
      .setContent([
        builder.fields(
          subscribers.get('name'),
          subscribers.get('email'),
          subscribers.get('status')
        ),
      ])
      .withInitialData(subscriber)
      .setSubmitAction({ label: 'Save subscriber' })
  }
)

const subscriberCreate = subscribers.view('create', (_, view) => {
  view.setTitle('Add subscriber')
  const builder = form(createSubscriber)
  return builder
    .setContent([
      builder.fields(subscribers.get('name'), subscribers.get('email'), subscribers.get('status')),
    ])
    .withInitialData({ status: 'pending' })
    .setSubmitAction({ label: 'Add subscriber' })
})

const subscriberList: ViewDefinition<
  'subscribers',
  'list',
  readonly [],
  {
    filters: typeof listFilters
    status: typeof statusFilters
    paginator: typeof listPaginator
  }
> = subscribers.view(
  'list',
  { filters: listFilters, status: statusFilters, paginator: listPaginator },
  async (ctx, view) => {
    view.setTitle('Subscribers')
    const { filters: applied, status: selected, paginator } = ctx.parse(view)
    const [{ rows, total }, counts] = await Promise.all([
      repositories.subscribers.list({
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(selected.status === undefined ? {} : { status: selected.status }),
        ...paginator,
      }),
      repositories.subscribers.countsByStatus({
        ...(applied.search === undefined ? {} : { search: applied.search }),
      }),
    ])
    return section().setContent([
      panel([
        segments(view.state.status, { counts, tones: subscriberStatus.tones }),
        table(rows)
          .setFields(subscribers.pick('email', 'name', 'status', 'createdAt', 'subscribedAt'))
          .setPaginator(view.state.paginator, { total })
          .setRowActions([
            visitTo(subscriberEdit, (row) => [row.id], { text: 'Edit', mode: 'drawer' }),
          ]),
      ])
        .setTitle('Subscribers')
        .setDescription(`${total} ${total === 1 ? 'subscriber' : 'subscribers'}`)
        .setFilters(view.state.filters)
        .setActions([
          visitTo(subscriberCreate, [], {
            text: 'Add subscriber',
            icon: 'add',
            mode: 'drawer',
            primary: true,
          }),
        ]),
    ])
  }
)

export default subscribers
