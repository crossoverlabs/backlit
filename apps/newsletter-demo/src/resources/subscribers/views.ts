import { blocks, fields, linkTo, submitTo, visitTo } from '@backlit/sdk'

import { listFilters, listPaginator, statusFilters, subscribers } from './resource.ts'
import { createSubscriber, sendConfirmation, updateSubscriber } from './actions.ts'
import { subscriberStatus } from '../../enums/main.ts'
import { repositories } from '../../container.ts'
import { uuidSchema } from '../../schemas.ts'

const subscriberEdit = subscribers.view('edit', ['id']).use(async (ctx, view) => {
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
      builder.fields(subscribers.get('name'), subscribers.get('email'), subscribers.get('status')),
    ])
    .withInitialData(subscriber)
    .setSubmitAction({ label: 'Save subscriber' })
})

const subscriberCreate = subscribers.view('create').use((_, view) => {
  view.setTitle('Add subscriber')
  const builder = blocks.form(createSubscriber)
  return builder
    .setContent([
      builder.fields(subscribers.get('name'), subscribers.get('email'), subscribers.get('status')),
    ])
    .withInitialData({ status: 'pending' })
    .setSubmitAction({ label: 'Add subscriber' })
})

export const subscriberList = subscribers
  .view('list', { filters: listFilters, status: statusFilters, paginator: listPaginator })
  .use(async (ctx, view) => {
    view.setTitle('Subscribers')
    const { filters, status, paginator } = ctx.parse(view)
    // The segment counts leave the selected status out, so a segment shows
    // what it would hold if it were picked.
    const searched = filters.apply({})
    const [{ rows, total }, counts] = await Promise.all([
      repositories.subscribers.list(paginator.apply(status.apply(searched))),
      repositories.subscribers.countsByStatus(searched),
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
  })
