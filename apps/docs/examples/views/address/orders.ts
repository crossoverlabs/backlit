import { callout, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

const detail = orders.view(
  'detail',
  { params: ['id'] },
  (ctx) => callout(`Order ${ctx.paramValues.id}`)
)

// [!code highlight]
const detailAddress = detail.getAddress([42])

orders.view('address', () =>
  callout(`Address: ${detailAddress.key}`)
)

export default orders
