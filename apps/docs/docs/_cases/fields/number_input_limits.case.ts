import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('seats', {
    label: 'Seats',
    min: 1, // [!code highlight]
    max: 50, // [!code highlight]
    step: 5, // [!code highlight]
  })
}
