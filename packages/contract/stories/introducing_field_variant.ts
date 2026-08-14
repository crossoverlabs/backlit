/*
 * @backlit/contract
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { TextField } from '@backlit/contract'

declare module '@backlit/contract' {
  interface TextDisplayVariants {
    code: 'code'
  }
}

export const source = {
  kind: 'text',
  name: 'source',
  label: 'Source',
  displayVariant: 'code',
} satisfies TextField
