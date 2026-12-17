/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldBase } from '@usebacklit/protocol'

/**
 * Optional field label and description inherited from the protocol’s
 * `FieldBase`.
 *
 * @example
 * ```ts
 * const options: FieldLabelOptions = { label: 'Paid', description: 'The invoice is paid' }
 * ```
 */
export type FieldLabelOptions = Partial<Pick<FieldBase, 'label' | 'description'>>

/**
 * Report a value that could not be sent. A reporter can throw, warn or collect
 * the defect. Returning `undefined` lets a remapper write `return
 * report(reason)`.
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
