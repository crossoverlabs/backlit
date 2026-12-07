import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('stock', {
    label: 'Stock',
    inputVariant: 'input', // [!code highlight]
  })
}
