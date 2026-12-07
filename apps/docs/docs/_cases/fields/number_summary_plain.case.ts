import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('stock', {
    label: 'Stock',
    summaryVariant: 'plain', // [!code highlight]
  })
}
