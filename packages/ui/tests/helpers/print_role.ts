/**
 * A custom role that the tests give no component, so a field in this role
 * shows its value as plain text.
 */
export interface PrintRoleVariants {
  boolean: never
}

declare module '@usebacklit/protocol' {
  interface FieldRoleRegistry {
    print: PrintRoleVariants
  }
}
