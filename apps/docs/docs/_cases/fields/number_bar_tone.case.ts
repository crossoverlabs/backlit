import { fields } from '@usebacklit/sdk'

export default () => {
  return fields
    .number('storageUsed', {
      label: 'Storage used',
      format: 'fileSize',
      detailVariant: 'bar',
      max: 5000000000,
    })
    .configure((row: { storageUsed: number }) => ({
      tone: row.storageUsed >= 4000000000 ? 'danger' : 'success', // [!code highlight]
    }))
}
