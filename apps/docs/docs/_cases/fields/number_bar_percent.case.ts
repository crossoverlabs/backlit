import { fields } from '@usebacklit/sdk'

export default () => {
  return fields.number('completion', {
    label: 'Completion',
    format: 'percent',
    summaryVariant: 'bar', // [!code highlight]
    detailVariant: 'bar', // [!code highlight]
  })
}
