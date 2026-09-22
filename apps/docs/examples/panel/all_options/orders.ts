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
    // [!code highlight:23]
    blocks
      .panel([
        blocks
          .callout(
            'This order left the warehouse at 09:30.'
          )
          .setTone('success'),
      ])
      .setTitle('Order 1042', { icon: 'orders' })
      .setDescription(
        'Placed by A. Customer on 12 August 2026.',
        {
          icon: 'activity',
        }
      )
      .setBadge('Shipped', {
        icon: 'shipping',
        tone: 'success',
      })
      .setFilters(view.state.filters)
      .setFootnote(
        'Carrier updates can take up to one hour.',
        {
          icon: 'activity',
        }
      )
  )

export default orders
