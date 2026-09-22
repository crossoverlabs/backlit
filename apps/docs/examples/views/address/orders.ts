import { blocks, defineResource } from '@backlit/sdk'

const orders = defineResource('orders', [])

const detail = orders
  .view('detail', ['id'])
  .use((ctx) =>
    blocks.callout(`Order ${ctx.paramValues.id}`)
  )

// [!code highlight]
const detailAddress = detail.getAddress([42])

orders
  .view('address')
  .use(() =>
    blocks.callout(`Address: ${detailAddress.key}`)
  )

export default orders
