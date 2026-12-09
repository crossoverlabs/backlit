import type { NumberPlainOptions } from '@usebacklit/protocol'

/**
 * A number format that the tests add, as an app adds one. A rank is a whole
 * number, so it leaves out `decimals`, and `ordinal` is its own option.
 */
export type RankFormatOptions = Omit<NumberPlainOptions, 'decimals'> & {
  ordinal?: boolean
}

declare module '@usebacklit/protocol' {
  interface NumberFormats {
    rank: RankFormatOptions
  }
}
