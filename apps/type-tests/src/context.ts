/*
 * The declarations that an app merges into `@usebacklit/sdk`: the fields of
 * `User`, and a value that a middleware function sets on `Context`.
 */

declare module '@usebacklit/sdk' {
  interface User {
    id: number
    email: string
  }

  interface Context {
    tenant?: string
  }
}

export {}
