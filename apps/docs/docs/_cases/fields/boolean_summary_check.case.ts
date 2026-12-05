import { fields } from '@backlit/sdk'

export default () => {
  return fields.boolean('isPaid', {
    label: 'Paid',
    summaryVariant: 'check', // [!code highlight]
  })
}
