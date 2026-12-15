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
 * A resource module that exports its resource by name, and has no default
 * export.
 */
export const invoices = defineResource('invoices')
