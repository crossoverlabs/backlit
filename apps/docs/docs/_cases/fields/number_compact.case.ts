import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('revenue', {
    label: 'Revenue',
    format: 'currency',
    currency: 'USD',
    summaryVariant: 'compact', // [!code highlight]
  })
}
