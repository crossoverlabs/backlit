import { blocks, fields, linkTo, submitTo, visitTo } from '@backlit/sdk'

import { listFilters, listPaginator, statusFilters, subscribers } from './resource.ts'
import { createSubscriber, sendConfirmation, updateSubscriber } from './actions.ts'
import { subscriberStatus } from '../../enums/main.ts'
import { repositories } from '../../container.ts'
import { uuidSchema } from '../../schemas.ts'

/** The name and the email in one column of the list. */
const userColumn = fields.group('user', subscribers.pick('name', 'email'), { label: 'User' })

const subscriberEdit = subscribers.view('edit', ['id']).use(async (ctx, view) => {
  // Check the address
  if (!uuidSchema.safeParse(ctx.paramValues.id).success) {
    return ctx.fail('This subscriber does not exist.')
  }

  // Read
  const subscriber = await repositories.subscribers.find(ctx.paramValues.id)

  // Guard
  if (!subscriber) {
    return ctx.fail('This subscriber no longer exists.')
  }

  // Describe the page
  view.setTitle(subscriber.name || subscriber.email)

  // Build
  const form = blocks.form(updateSubscriber)
  const subscriberFields = form.fields(
    subscribers.get('name'),
    subscribers.get('email'),
    subscribers.get('status')
  )

  // Compose
  return form
    .setContent([subscriberFields])
    .withInitialData(subscriber)
    .setSubmitAction({ label: 'Save subscriber' })
})

const subscriberCreate = subscribers.view('create').use((_, view) => {
  // Describe the page
  view.setTitle('Add subscriber')

  // Build
  const form = blocks.form(createSubscriber)
  const subscriberFields = form.fields(
    subscribers.get('name'),
    subscribers.get('email'),
    subscribers.get('status')
  )

  // Compose
  return form
    .setContent([subscriberFields])
    .withInitialData({ status: 'pending' })
    .setSubmitAction({ label: 'Add subscriber' })
})

export const subscriberList = subscribers
  .view('list', { filters: listFilters, status: statusFilters, paginator: listPaginator })
  .use(async (ctx, view) => {
    // Read. The segment counts leave the selected status out, so a segment
    // shows what it would hold if it were picked.
    const { filters, status, paginator } = ctx.parse(view)
    const searched = filters.apply({})
    const [{ rows, total }, counts] = await Promise.all([
      repositories.subscribers.list(paginator.apply(status.apply(searched))),
      repositories.subscribers.countsByStatus(searched),
    ])

    // Describe the page
    view.setTitle('Subscribers')

    // Build
    const addSubscriber = visitTo(subscriberCreate, [], {
      text: 'Add subscriber',
      icon: 'add',
      mode: 'drawer',
      primary: true,
    })
    const openSubscriber = linkTo(subscriberEdit, (row: (typeof rows)[number]) => [row.id], {
      mode: 'drawer',
    })
    // The dialog prevents an email to a person after one wrong click.
    const confirmationDialog = (row: (typeof rows)[number]) => ({
      title: 'Send the confirmation email?',
      description: `${row.email} gets an email with a link that confirms the subscription.`,
      submitLabel: 'Send email',
    })
    // Only a pending subscriber has a confirmation to send.
    const sendConfirmationAction = submitTo(
      sendConfirmation,
      (row: (typeof rows)[number]) => [row.id],
      (row) => ({ text: 'Send confirmation', skip: row.status !== 'pending' })
    ).setDialog(confirmationDialog)
    const subscriberTable = blocks
      .table(rows)
      .setFields([userColumn, ...subscribers.pick('status', 'subscribedAt')])
      .setPaginator(view.state.paginator, { total })
      .onRowClick(openSubscriber)
      .setRowActions([sendConfirmationAction])
    const tablePanel = blocks.panel([subscriberTable])
    const statusSegments = blocks.segments(view.state.status, {
      counts,
      tones: subscriberStatus.tones,
    })
    // The tabs are on the page and the panel is the box of the rows, as on
    // the list of newsletters. The untitled section keeps the two together.
    const listSection = blocks.section().setContent([statusSegments, tablePanel])

    // Compose. The section has the title, the filters, and the actions, as the
    // list of newsletters has. Thus the two list pages have one structure.
    return blocks
      .section('Subscribers')
      .setFilters(view.state.filters)
      .setActions([addSubscriber])
      .setContent([listSection])
  })
