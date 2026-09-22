import {
  blocks,
  defineFilters,
  defineResource,
  filters,
} from '@backlit/sdk'

const orders = defineResource('orders', [])
const orderFilters = defineFilters([
  filters.text('search').setLabel('Search activity'),
])

orders
  .view('detail', { filters: orderFilters })
  .use((_ctx, view) =>
    // [!code highlight:15]
    blocks
      .section('Order activity')
      .setDescription(
        'Payment and shipment updates for this order.'
      )
      .setFilters(view.state.filters)
      .setContent([
        blocks
          .panel([
            blocks.callout(
              'The order left the warehouse at 09:30.'
            ),
          ])
          .setTitle('Timeline'),
      ])
      .setAside([
        blocks
          .panel([blocks.callout('A. Customer')])
          .setTitle('Customer'),
      ])
  )

export default orders
