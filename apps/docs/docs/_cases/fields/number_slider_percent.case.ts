import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('discount', {
    label: 'Discount',
    format: 'percent',
    inputVariant: 'slider', // [!code highlight]
    step: 5,
  })
}
