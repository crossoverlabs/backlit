/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField } from '@backlit/contract'

export interface SummaryRoleVariants {
  text: 'excerpt' | 'html_excerpt'
}

declare module '@backlit/contract' {
  interface FieldRoleRegistry {
    summary: SummaryRoleVariants
  }
}

export const description = {
  kind: 'text',
  name: 'description',
  label: 'Description',
  summaryVariant: 'excerpt',
} satisfies TextField
