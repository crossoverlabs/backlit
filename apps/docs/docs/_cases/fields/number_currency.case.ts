import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('price', {
    label: 'Price',
    format: 'currency', // [!code highlight]
    currency: 'USD', // [!code highlight]
  })
}
