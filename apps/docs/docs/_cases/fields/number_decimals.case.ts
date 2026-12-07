import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('weight', {
    label: 'Weight',
    decimals: 2, // [!code highlight]
  })
}
