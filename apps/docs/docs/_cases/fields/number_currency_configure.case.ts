import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .number('total', {
      label: 'Total',
      format: 'currency',
    })
    .configure((row: { currency: string }) => ({
      currency: row.currency, // [!code highlight]
    }))
}
