/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ReportDefect } from '../../src/main.ts'

/** A defect reporter that keeps each reason it receives in `reasons`. */
export function collectDefects() {
  const reasons: string[] = []
  const report: ReportDefect = (reason) => {
    reasons.push(reason)
    return undefined
  }
  return { report, reasons }
}
