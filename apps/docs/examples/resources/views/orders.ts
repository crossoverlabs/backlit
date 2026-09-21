import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

orders.view('list', () => callout('Order list'))

orders.view('overview', () => {
  // [!code highlight]
  const listView = orders.getView('list')
  return callout(`Registered view: ${listView?.name}`)
})

export default orders
