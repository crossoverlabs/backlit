import { blocks } from '@usebacklit/sdk'

export default () => {
  return blocks.callout('Payment overdue', {
    description: 'Send a reminder to the customer before retrying the card.',
    tone: 'warning', // [!code highlight]
  })
}
