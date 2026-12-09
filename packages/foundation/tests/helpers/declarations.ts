/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The tests add to `User`, `Context` and `Protocols` as an app and an
 * integration do, by declaration merging. `User` and `Protocols` come from
 * the subpath `./types`, and the class `Context` from the main entry.
 */
declare module '../../src/types.ts' {
  interface User {
    id: number
  }

  interface Protocols {
    mcp: 'mcp'
  }
}

declare module '../../src/main.ts' {
  interface Context {
    tenant?: string
  }
}

export {}
