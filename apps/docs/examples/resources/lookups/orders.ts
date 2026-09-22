import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const orders = defineResource('orders', [
  fields.number('id'),
  fields.text('customer'),
])

orders.lookup('picker', (_ctx, lookup) =>
  lookup
    .setFields(orders.pick('id', 'customer'))
    .withData([])
)

orders.view('overview', () => {
  // [!code highlight]
  const picker = orders.getLookup('picker')
  return blocks.callout(
    `Registered lookup: ${picker?.name}`
  )
})

export default orders
