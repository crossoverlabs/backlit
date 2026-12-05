import { fields } from '@backlit/sdk'

export default () => {
  return fields.boolean('isPaid', {
    label: 'Paid',
    summaryVariant: 'badge', // [!code highlight]
  })
}
