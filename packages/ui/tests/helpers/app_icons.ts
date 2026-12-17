/**
 * Tests register `logo` and `close` by augmenting `@usebacklit/ui`.
 * The default registry has neither icon, so tests supply them through the provider.
 */
declare module '@usebacklit/ui' {
  interface IconNames {
    logo: 'logo'
    close: 'close'
  }
}

export {}
