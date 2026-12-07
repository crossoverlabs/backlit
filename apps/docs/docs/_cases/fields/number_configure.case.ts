import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .number('weight', {
      label: 'Weight',
    })
    .configure((row: { isPrecise: boolean }) => ({
      decimals: row.isPrecise ? 3 : 1, // [!code highlight]
    }))
}
