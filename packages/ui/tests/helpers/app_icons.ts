/**
 * The names of the interface icons that the tests add, as an app adds them:
 * by module augmentation of `@usebacklit/ui`. No default icon answers to
 * them, so a test gives each icon through the provider.
 */
declare module '@usebacklit/ui' {
  interface IconNames {
    logo: 'logo'
    close: 'close'
  }
}

export {}
