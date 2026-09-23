import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const webhooks = defineResource('webhooks', [
  // [!code highlight]
  fields.json('payload', { label: 'Payload' }),
])

webhooks.view('detail').use(() =>
  blocks
    .datalist({
      payload: {
        event: 'invoice.paid',
        amount: 4900,
        currency: 'usd',
        lines: [{ plan: 'pro', seats: 12 }],
      },
    })
    .setFields(webhooks.pick('payload'))
)

export default webhooks
