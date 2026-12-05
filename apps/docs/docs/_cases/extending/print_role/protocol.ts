export interface BooleanPrintVariants {
  yes_no: 'yes_no'
  check: 'check'
}

export type BooleanPrintVariant = BooleanPrintVariants[keyof BooleanPrintVariants]

export interface PrintRoleVariants {
  boolean: BooleanPrintVariant
}

declare module '@usebacklit/protocol' {
  interface FieldRoleRegistry {
    print: PrintRoleVariants
  }
}
