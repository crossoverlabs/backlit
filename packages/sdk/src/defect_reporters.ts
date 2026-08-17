/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DefectReporter } from './types.ts'

/** Reports a defect without interrupting node creation. */
export const warnOnDefect: DefectReporter = (defect) => {
  const where = defect.index === undefined ? '' : ` at row ${defect.index}`
  const what = defect.field === undefined ? 'target' : `field "${defect.field}"`
  console.warn(`[backlit] ${what}${where}: ${defect.reason}`)
}
