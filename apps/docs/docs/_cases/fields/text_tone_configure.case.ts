import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .text('status', {
      label: 'Status',
      summaryVariant: 'indicator',
    })
    .configure((row: { status: string }) => ({
      tone: row.status === 'Active' ? 'success' : 'warning', // [!code highlight]
    }))
}
