/**
 * A custom role that the tests register and give no component, so a field in
 * this role falls back to its summary component.
 */
export interface PrintRoleVariants {
  boolean: never
}

declare module '@backlit/protocol' {
  interface FieldRoleRegistry {
    print: PrintRoleVariants
  }
}
