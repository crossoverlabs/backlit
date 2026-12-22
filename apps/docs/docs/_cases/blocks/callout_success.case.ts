import { blocks } from '@usebacklit/sdk'

export default () => {
  return blocks.callout('Payout settled', {
    description: 'Funds were deposited to the bank account ending in 4242.',
    tone: 'success', // [!code highlight]
  })
}
