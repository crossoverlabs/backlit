/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberPlainOptions } from '@usebacklit/protocol'

/**
 * Add a custom rank format. Ranks are integers, so this format omits
 * `decimals` and adds an `isOrdinal` option.
 */
export type RankFormatOptions = Omit<NumberPlainOptions, 'decimals'> & {
  isOrdinal?: boolean
}

declare module '@usebacklit/protocol' {
  interface NumberFormats {
    rank: RankFormatOptions
  }
}
