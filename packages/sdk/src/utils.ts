/*
 * @backlit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DefectReporter } from './types.ts'

/**
 * Reports defects to the console without interrupting the render. This is the
 * safe default for the request path: a broken cell must never take the table
 * down. Swap it via `onDefect` to throw in development or collect for a report.
 */
export const warnOnDefect: DefectReporter = (defect) => {
  console.warn(`[backlit] table column "${defect.key}" at row ${defect.rowIndex}: ${defect.reason}`)
}
