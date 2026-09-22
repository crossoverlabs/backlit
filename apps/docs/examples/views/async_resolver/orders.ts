import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

// [!code highlight:5]
orders.view('list').use(async () => {
  const count = await Promise.resolve(12)

  return blocks.callout(`${count} orders need attention.`)
})

export default orders
