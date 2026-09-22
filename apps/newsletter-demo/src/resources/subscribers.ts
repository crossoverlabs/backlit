import {
  blocks,
  defineFilters,
  definePaginator,
  defineResource,
  fields,
  filters,
  linkTo,
  submitTo,
  visitTo,
  type ViewDefinition,
} from '@backlit/sdk'

import { subscriberStatus } from '../enums/main.ts'
import { repositories, services } from '../container.ts'
import { E_EMAIL_NOT_SENT, E_SENDER_NOT_CONFIGURED } from '../errors.ts'
import {
  createSubscriberSchema,
  sendConfirmationSchema,
  updateSubscriberSchema,
  uuidSchema,
} from '../schemas/main.ts'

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

const createSubscriber = subscribers.action('create', createSubscriberSchema, async (ctx) => {
  const subscriber = await repositories.subscribers.create({
    email: ctx.data.email,
    name: ctx.data.name || null,
    status: ctx.data.status,
  })
  if (!subscriber) {
    return ctx.fail('A subscriber with this email already exists.')
  }
  return ctx.redirectTo(subscriberList).notify({ text: 'Subscriber added.', tone: 'success' })
})

const updateSubscriber = subscribers.action(
  'update',
  ['id'],
  updateSubscriberSchema,
  async (ctx) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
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

const sendConfirmation = subscribers.action(
  'send_confirmation',
  ['id'],
  sendConfirmationSchema,
  async (ctx) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This subscriber does not exist.')
    }

    try {
      const result = await services.subscriptions.sendConfirmation(ctx.paramValues.id)
      if (result.kind === 'not_pending') {
        return ctx.fail('This subscriber is not pending.')
      }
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

    return ctx.notify({ text: 'Confirmation email sent.', tone: 'success' })
  }
)

const subscriberEdit: ViewDefinition<'subscribers', 'edit', readonly ['id']> = subscribers.view(
  'edit',
  ['id'],
  async (ctx, view) => {
    if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
      return ctx.fail('This subscriber does not exist.')
    }

    const subscriber = await repositories.subscribers.find(ctx.paramValues.id)
    if (!subscriber) {
      return ctx.fail('This subscriber no longer exists.')
    }

    view.setTitle(subscriber.name || subscriber.email)
    const builder = blocks.form(updateSubscriber)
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
  const builder = blocks.form(createSubscriber)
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
    const { filters, status, paginator } = ctx.parse(view)
    const applied = filters.values
    const selected = status.values
    const [{ rows, total }, counts] = await Promise.all([
      repositories.subscribers.list({
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(selected.status === undefined ? {} : { status: selected.status }),
        ...paginator.values,
      }),
      repositories.subscribers.countsByStatus({
        ...(applied.search === undefined ? {} : { search: applied.search }),
      }),
    ])
    // The section has the title, the filters, and the actions, as the list
    // of newsletters has. Thus the two list pages have one structure.
    return (
      blocks
        .section('Subscribers')
        .setFilters(view.state.filters)
        .setActions([
          visitTo(subscriberCreate, [], {
            text: 'Add subscriber',
            icon: 'add',
            mode: 'drawer',
            primary: true,
          }),
        ])
        // The tabs are on the page and the panel is the box of the rows, as on
        // the list of newsletters.
        .setContent([
          blocks.section().setContent([
            blocks.segments(view.state.status, { counts, tones: subscriberStatus.tones }),
            blocks.panel([
              blocks
                .table(rows)
                .setFields([
                  fields.group('user', subscribers.pick('name', 'email'), { label: 'User' }),
                  ...subscribers.pick('status', 'subscribedAt'),
                ])
                .setPaginator(view.state.paginator, { total })
                .onRowClick(linkTo(subscriberEdit, (row) => [row.id], { mode: 'drawer' }))
                .setRowActions([
                  // Only a pending subscriber has a confirmation to send.
                  // The dialog prevents an email to a person after one wrong click.
                  // The call with `setDialog` gets no row type from the table, thus the
                  // first callback names it.
                  submitTo(
                    sendConfirmation,
                    (row: (typeof rows)[number]) => [row.id],
                    (row) => ({ text: 'Send confirmation', skip: row.status !== 'pending' })
                  ).setDialog((row) => ({
                    title: 'Send the confirmation email?',
                    description: `${row.email} gets an email with a link that confirms the subscription.`,
                    submitLabel: 'Send email',
                  })),
                ]),
            ]),
          ]),
        ])
    )
  }
)

export default subscribers
