import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('orderNumber', {
    label: 'Order',
    format: 'identifier', // [!code highlight]
  })
}
