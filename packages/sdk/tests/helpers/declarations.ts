/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * The tests add a macro and a getter to `Context` and to `HttpData`, as an
 * app does with `declare module '@usebacklit/sdk'`. Inside `sdk`, TypeScript
 * does not augment the package by its own name, so the tests augment the
 * entry file that `@usebacklit/sdk` points to.
 */
declare module '../../src/main.ts' {
  interface Context {
    can(ability: string): boolean
    locale: string
  }

  interface HttpData {
    accepts(type: string): boolean
    requestId: string
  }
}

export {}
