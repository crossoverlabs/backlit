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
 * Extend `User` through `./types` and `Context` through the main entry point.
 */
declare module '../../src/types.ts' {
  interface User {
    id: number
  }
}

declare module '../../src/main.ts' {
  interface Context {
    tenant?: string
    can(ability: string): boolean
    locale: string
  }
}

export {}
