import type { GetFieldRoleAndVariantFor, NumberFormatAndOptions, Tone } from '@usebacklit/protocol'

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
