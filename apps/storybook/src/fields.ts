import type { GetFieldRoleAndVariantFor, NumberFormatAndOptions, Tone } from '@usebacklit/protocol'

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
