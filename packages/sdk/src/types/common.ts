/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Reports a value that could not be sent, and returns `undefined` so the
 * caller can return it in the same statement. Where the defect goes, and
 * what to do about it — throw, warn, or collect — are the reporter's.
 *
 * @example
 * ```ts
 * const report: ReportDefect = (reason) => {
 *   console.warn(reason)
 *   return undefined
 * }
 * ```
 */
export type ReportDefect = (reason: string) => undefined
