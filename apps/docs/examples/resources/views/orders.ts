import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('list').use(() => blocks.callout('Order list'))

orders.view('overview').use(() => {
  // [!code highlight]
  const listView = orders.getView('list')
  return blocks.callout(
    `Registered view: ${listView?.name}`
  )
})

export default orders
