import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('price', {
    label: 'Price',
    format: 'currency',
    currency: 'USD',
    suffix: '/ month', // [!code highlight]
  })
}
