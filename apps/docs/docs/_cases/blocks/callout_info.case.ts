import { blocks } from '@usebacklit/sdk'

export default () => {
  return blocks.callout('Automatic tax calculation enabled', {
    description: 'Regional tax rates now apply to all newly created invoices.',
    tone: 'info', // [!code highlight]
  })
}
