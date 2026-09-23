/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { readJsonText } from '../read_json.ts'
import type { FieldRemapper } from '../../types.ts'

/**
 * The display value of a JSON field is the JSON text ([[0201]]). A string
 * passes as it is, and an object is stringified without an indent: the
 * renderer parses the text and lays it out.
 */
export const remapDisplayJson: FieldRemapper<'display', 'json'> = (
  value,
  field,
  record,
  _parent,
  report
) => {
  if (!Object.hasOwn(record, field.name)) {
    return report('the field is missing from the record')
  }

  return readJsonText(value, report)
}
