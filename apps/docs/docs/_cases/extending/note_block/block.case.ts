import { blocks } from '@usebacklit/sdk'
import './sdk.ts'

export default () => {
  return blocks.note('Billing review', {
    body: 'Account flagged for manual verification before next payout.',
    tone: 'info',
    children: [
      blocks.callout('VAT ID pending', {
        description: 'Request updated tax documentation from the customer.',
        tone: 'warning',
      }),
    ],
  })
}
