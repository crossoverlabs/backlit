import './protocol.ts'
import { remappers } from '@backlit/sdk'
import type {
  BacklitExtension,
  FieldRemapper,
} from '@backlit/sdk/types'
// [!code highlight]
const text: FieldRemapper<'summary', 'text'> = (
  value,
  _field,
  _record,
  _parent,
  report
) => {
  if (value === null || value === undefined) return null
  if (typeof value !== 'string')
    return report('expected a string')
  return value.length > 40
    ? `${value.slice(0, 37)}...`
    : value
}
export const summary: BacklitExtension = () => {
  remappers.registerRole('summary', { text })
  return { name: 'summary', version: '1.0.0' }
}
