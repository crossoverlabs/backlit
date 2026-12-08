import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('orderNumber', {
    label: 'Order number',
    format: 'identifier', // [!code highlight]
  })
}
