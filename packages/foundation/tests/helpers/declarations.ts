/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The tests add to `User`, `Context`, `HttpData` and `Protocols` as an app
 * and an integration do, by declaration merging. `User` and `Protocols` come
 * from the subpath `./types`, and the classes `Context` and `HttpData` from
 * the main entry. `can` and `accepts` type a macro, and `locale` and
 * `requestId` type a getter.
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
    can(ability: string): boolean
    locale: string
  }

  interface HttpData {
    accepts(type: string): boolean
    requestId: string
  }
}

export {}
