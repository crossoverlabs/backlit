/*
 * @usebacklit/protocol
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Conditioned } from '../conditions.ts'
import type { LinkTargetAddress } from '../targets.ts'

export type Cardinality = 'one' | 'many'

export type FieldBase = Conditioned & {
  /** The field's name — the key its value travels under in data and initial values. */
  name: string
  label: string
  /**
   * A line of supporting text for the label. It is declared with the field, so
   * the same wording reaches a datalist, a form and a table header without
   * being restated at each one.
   */
  description?: string
  /** Navigation attached to the field's complete display value. */
  link?: LinkTargetAddress
}
