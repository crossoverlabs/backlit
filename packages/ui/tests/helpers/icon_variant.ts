/**
 * A Summary role variant that the tests add to the boolean field. No built-in
 * component draws it, so the app draws it and hands the other variants to the
 * built-in component.
 */
declare module '@usebacklit/protocol' {
  interface BooleanSummaryVariants {
    icon: 'icon'
  }
}

export {}
