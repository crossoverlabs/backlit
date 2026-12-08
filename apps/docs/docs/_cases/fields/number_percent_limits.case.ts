import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('discount', {
    label: 'Discount',
    format: 'percent',
    min: 0, // [!code highlight]
    max: 1, // [!code highlight]
    step: 5, // [!code highlight]
  })
}
