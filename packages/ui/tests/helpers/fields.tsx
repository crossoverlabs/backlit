import type React from 'react'
import type {
  Field,
  GetFieldRoleAndVariantFor,
  NumberFormatAndOptions,
  Tone,
} from '@usebacklit/protocol'
import type { Defect } from '@usebacklit/ui-core'

import { BacklitProvider, type ComponentRegistry, type IconRegistry } from '../../src/main.ts'
import { createMemoryRouter } from '../../src/routers/memory_router.ts'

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
  roleAndVariant: RoleAndVariant & NumberFormatAndOptions
) {
  return { kind: 'number' as const, name: 'stock', label: 'Stock', ...roleAndVariant }
}

/**
 * A field named `stars` of the kind `rating` in the summary role. `ui` does
 * not know the kind, as when a server on a newer protocol sends it.
 */
export function ratingField() {
  return {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'summary',
  } as unknown as Exclude<Field, { role: 'input' }>
}

/**
 * A field named `stars` of the kind `rating` in the input role. `ui` does
 * not know the kind, as when a server on a newer protocol sends it.
 */
export function ratingInputField() {
  return {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'input',
  } as unknown as Extract<Field, { role: 'input' }>
}

/**
 * A Backlit provider for one test, with a router in memory at `/`. It keeps each defect it receives in
 * `defects`, layers `components` over the built-in components, and layers
 * `icons` over the default icons.
 */
export function providerWith(components?: ComponentRegistry, icons?: IconRegistry) {
  const defects: Defect[] = []
  const router = createMemoryRouter('/')
  function Provider({ children }: { children: React.ReactNode }) {
    return (
      <BacklitProvider
        router={router}
        endpoint="/backlit"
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
