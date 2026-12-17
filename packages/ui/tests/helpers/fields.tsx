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

/** Build `isPaid` as a boolean field. */
export function booleanField<const FieldOptions extends GetFieldRoleAndVariantFor<'boolean'>>(
  fieldOptions: FieldOptions
) {
  return { kind: 'boolean' as const, name: 'isPaid', label: 'Paid', ...fieldOptions }
}

/** Build `status` as a text field with an optional tone. */
export function textField<const FieldOptions extends GetFieldRoleAndVariantFor<'text'>>(
  fieldOptions: FieldOptions & { tone?: Tone }
) {
  return { kind: 'text' as const, name: 'status', label: 'Status', ...fieldOptions }
}

/** Build `stock` as a number field with format-specific options. */
export function numberField<const FieldOptions extends GetFieldRoleAndVariantFor<'number'>>(
  fieldOptions: FieldOptions & NumberFormatAndOptions
) {
  return { kind: 'number' as const, name: 'stock', label: 'Stock', ...fieldOptions }
}

/**
 * Simulate a newer server sending an unknown field kind in the summary role.
 */
export function ratingSummaryField() {
  return {
    kind: 'rating',
    name: 'stars',
    label: 'Stars',
    role: 'summary',
  } as unknown as Exclude<Field, { role: 'input' }>
}

/**
 * Simulate a newer server sending an unknown field kind in the input role.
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
export function createFieldTestProvider(components?: ComponentRegistry, icons?: IconRegistry) {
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
