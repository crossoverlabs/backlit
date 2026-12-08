import type React from 'react'
import type {
  GetFieldRoleAndVariantFor,
  NumberCurrencyOptions,
  NumberFileSizeOptions,
  NumberFormat,
  NumberOptions,
  NumberUnitOptions,
  Tone,
} from '@usebacklit/protocol'
import type { Defect } from '@usebacklit/ui-core'

import { BacklitProvider, type ComponentRegistry, type IconRegistry } from '../../src/main.ts'

/** A boolean field named `isPaid`, as the server sends it in one role and variant. */
export function booleanField<const RoleAndVariant extends GetFieldRoleAndVariantFor<'boolean'>>(
  roleAndVariant: RoleAndVariant
) {
  return { kind: 'boolean' as const, name: 'isPaid', label: 'Paid', ...roleAndVariant }
}

/** A text field named `status`, as the server sends it in one role and variant. */
export function textField<const RoleAndVariant extends GetFieldRoleAndVariantFor<'text'>>(
  roleAndVariant: RoleAndVariant & { tone?: Tone }
) {
  return { kind: 'text' as const, name: 'status', label: 'Status', ...roleAndVariant }
}

/** A number field named `stock`, as the server sends it in one role and variant. */
export function numberField<const RoleAndVariant extends GetFieldRoleAndVariantFor<'number'>>(
  roleAndVariant: RoleAndVariant &
    NumberOptions &
    NumberCurrencyOptions &
    NumberUnitOptions &
    NumberFileSizeOptions & { format?: NumberFormat }
) {
  return { kind: 'number' as const, name: 'stock', label: 'Stock', ...roleAndVariant }
}

/**
 * A Backlit provider for one test. It keeps each defect it receives in
 * `defects`, layers `components` over the built-in components, and layers
 * `icons` over the default icons.
 */
export function providerWith(components?: ComponentRegistry, icons?: IconRegistry) {
  const defects: Defect[] = []
  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider
        {...(components && { components })}
        {...(icons && { icons })}
        onDefect={(defect) => {
          defects.push(defect)
        }}
      >
        {children}
      </BacklitProvider>
    )
  }
  return { Provider, defects }
}
