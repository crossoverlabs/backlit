import {
  blocks,
  defineResource,
  fields,
  visitTo,
} from '@backlit/sdk'
const orders = defineResource('orders', [
  fields.text('number'),
])
const list = orders
  .view('list')
  .use(() => blocks.callout('Orders'))
// [!code highlight]
orders.view('detail', ['id']).use((ctx, view) => {
  view.setTitle('Order details').setBreadcrumb(
    { number: `ORD-${ctx.paramValues.id}` },
    {
      ancestors: [visitTo(list, [], { text: 'Orders' })],
      fields: orders.pick('number'),
    }
  )
  return blocks.callout('Paid in full.')
})
export default orders
