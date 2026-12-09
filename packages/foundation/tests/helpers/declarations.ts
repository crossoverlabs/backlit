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
 * integration do, by declaration merging.
 */
declare module '../../src/main.ts' {
  interface User {
    id: number
  }

  interface Context {
    tenant?: string
  }

  interface Protocols {
    mcp: 'mcp'
  }
}

export {}
