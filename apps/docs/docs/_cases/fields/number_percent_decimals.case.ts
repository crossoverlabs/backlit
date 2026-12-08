import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('taxRate', {
    label: 'Tax rate',
    format: 'percent',
    decimals: 2, // [!code highlight]
  })
}
