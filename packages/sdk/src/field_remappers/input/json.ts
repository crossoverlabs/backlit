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
 * The input value of a JSON field is the JSON text ([[0201]]). A string passes
 * as it is, so the person edits what the store holds. An object is
 * stringified with an indent of two, because the textarea shows the text as
 * it is. The textarea submits the text, and the action schema parses it
 * ([[0084]]).
 */
export const remapInputJson: FieldRemapper<'input', 'json'> = (
  value,
  _field,
  _record,
  _parent,
  report
) => {
  return readJsonText(value, report, 2)
}
