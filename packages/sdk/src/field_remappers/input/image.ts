/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { readImageUrl } from '../read_image_url.ts'
import type { FieldRemapper } from '../../types.ts'

/**
 * The input value of an image field is its URL ([[0202]]). A form edits the
 * URL as text; an upload is a later record.
 */
export const remapInputImage: FieldRemapper<'input', 'image'> = (
  value,
  _field,
  _record,
  _parent,
  report
) => {
  return readImageUrl(value, report)
}
