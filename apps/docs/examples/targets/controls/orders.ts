import {
  blocks,
  defineResource,
  fields,
  linkTo,
  submitTo,
  visitTo,
} from '@backlit/sdk'
import { z } from 'zod'
const orders = defineResource('orders', [
  fields.text('id'),
  fields.text('title'),
])
const detail = orders
  .view('detail', ['id'])
  .use((ctx) =>
    blocks.callout(`Order ${ctx.paramValues.id}`)
  )
const archive = orders
  .action('archive', ['id'], z.object({}))
  .use((ctx) => ctx.refresh())
const rename = orders
  .action(
    'rename',
    ['id'],
    z.object({ title: z.string().min(1) })
  )
  .use((ctx) => ctx.notify(ctx.data.title))
// [!code highlight]
orders.view('list').use(() =>
  blocks
    .panel([
      blocks
        .table([{ id: '42', title: 'Notebook' }])
        .setFields(orders.pick('title'))
        .onRowClick(linkTo(detail, (row) => [row.id]))
        .setRowActions([
          visitTo(detail, (row) => [row.id], {
            text: 'Open',
            mode: 'drawer',
          }),
          submitTo(
            archive,
            (row: { id: string }) => [row.id],
            {
              text: 'Archive',
              intent: 'destructive',
            }
          ).setDialog({
            title: 'Archive this order?',
            submitLabel: 'Archive',
          }),
          submitTo(
            rename,
            (row: { id: string }) => [row.id],
            {
              text: 'Rename',
            }
          )
            .setDialog({ title: 'Rename order' })
            .setFields(orders.pick('title')),
        ]),
    ])
    .setActions([
      visitTo(detail, ['42'], {
        text: 'Open order',
        mode: 'modal',
      }),
      submitTo(rename, ['42'], {
        text: 'Rename order',
        primary: true,
      })
        .withInitialData({ title: 'Notebook' })
        .setDialog({ title: 'Rename order' })
        .setFields(orders.pick('title')),
    ])
)
export default orders
