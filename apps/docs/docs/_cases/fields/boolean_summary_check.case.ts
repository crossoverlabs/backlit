import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.boolean('isPaid', {
    label: 'Paid',
    summaryVariant: 'check', // [!code highlight]
  })
}
