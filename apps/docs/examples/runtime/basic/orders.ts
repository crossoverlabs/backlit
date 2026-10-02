import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'

const orders = defineResource('orders', [
  fields.text('id', { label: 'ID' }),
  fields.text('title', { label: 'Title' }),
])
const rows = [{ id: '42', title: 'Notebook' }]

const summary = orders
  .zone('summary')
  .use(() => blocks.callout(`${rows.length} order`))
// [!code highlight]
orders.view('list').use(() => blocks.embed(summary))
orders
  .view('detail', ['id'])
  .use((ctx) =>
    blocks.callout(`Order ${ctx.paramValues.id}`)
  )
  .setAgentOptions({ description: 'Open an order by ID.' })
orders
  .lookup('search')
  .use((ctx, lookup) =>
    lookup
      .setFields(orders.pick('id', 'title'))
      .withData(
        rows.filter((row) =>
          row.title.includes(ctx.searchQuery)
        )
      )
  )
  .setAgentOptions({
    description: 'Find orders.',
    search: true,
  })
orders
  .action(
    'rename',
    ['id'],
    z.object({ title: z.string().min(1) })
  )
  .use((ctx) => {
    if (ctx.paramValues.id !== '42')
      return ctx.error(404, 'E_ORDER_NOT_FOUND')
    return ctx.notify(`Accepted: ${ctx.data.title}`)
  })

export default orders
