import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('raised', {
    label: 'Raised',
    format: 'currency',
    currency: 'USD',
    summaryVariant: 'bar', // [!code highlight]
    detailVariant: 'bar', // [!code highlight]
    max: 10000, // [!code highlight]
  })
}
