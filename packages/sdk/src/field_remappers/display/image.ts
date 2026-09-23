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

/** The display value of an image field is its URL ([[0202]]). */
export const remapDisplayImage: FieldRemapper<'display', 'image'> = (
  value,
  field,
  record,
  _parent,
  report
) => {
  if (!Object.hasOwn(record, field.name)) {
    return report('the field is missing from the record')
  }

  return readImageUrl(value, report)
}
