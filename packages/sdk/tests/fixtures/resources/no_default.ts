/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import { defineResource } from '../../../src/main.ts'

/**
 * Export the resource by name only to test a missing default export.
 */
export const invoices = defineResource('invoices')
