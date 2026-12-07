import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('seats', {
    label: 'Seats',
    format: 'integer', // [!code highlight]
  })
}
