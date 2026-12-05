import { fields } from '@backlit/sdk'
import './sdk.ts'

export default () => {
  return fields.rating('rating', { label: 'Rating', max: 5 })
}
