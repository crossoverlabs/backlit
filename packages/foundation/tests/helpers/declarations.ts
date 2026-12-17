/*
 * @usebacklit/foundation
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Use declaration merging to test extensions through both entry points.
 * Extend `User` and `Protocols` through `./types` and `Context` and `HttpData`
 * through the main entry point. Declare `can` and `accepts` as methods
 * and `locale`, `methodAndPath` and `requestId` as getters.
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
    methodAndPath: string
    requestId: string
  }
}

export {}
