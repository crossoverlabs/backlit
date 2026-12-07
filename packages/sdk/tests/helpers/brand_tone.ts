/**
 * A tone that the tests add to the open `Tones` registry, so type tests can
 * verify that a merged tone passes while an undeclared name fails.
 */
declare module '@usebacklit/protocol' {
  interface Tones {
    brand: 'brand'
  }
}

export {}
