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
 * app does with `declare module '@usebacklit/sdk'`. The `paths` of
 * `tsconfig.json` point `@usebacklit/sdk` at `src/main.ts`, so the tests
 * augment the same module as an app and as `src/resources/responses.ts`.
 */
declare module '@usebacklit/sdk' {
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
