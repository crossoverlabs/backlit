import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .number('stock', {
      label: 'Stock',
      format: 'integer',
    })
    .configure((row: { stock: number }) => ({
      tone: row.stock < 10 ? 'warning' : 'neutral', // [!code highlight]
    }))
}
