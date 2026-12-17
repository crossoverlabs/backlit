/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { Field, FieldRole, GetFieldRoleAndVariantFor } from '@usebacklit/protocol'

import debug from '../debug.ts'
import { remappers } from '../field_remappers/main.ts'
import type { FieldNodeOptions } from '../types/main.ts'

/**
 * Base class for built-in and custom field builders. It selects the role and
 * variant consistently across field kinds. Each builder adds its own properties
 * in `NODE_FOR`.
 */
export abstract class FieldBuilder {
  /**
   * Use the requested role if it has a remapper for this field kind. Otherwise,
   * try the block’s fallback role. If neither role has a remapper, throw
   * `RuntimeException` naming the requested role.
   *
   * Use the variant configured for the selected role, such as `summaryVariant`,
   * or the default variant from the registry.
   *
   * @param kind - The kind of the field
   * @param name - Field name to include in error messages
   * @param options - Requested role and optional fallback role
   * @param variantOptions - Role-specific settings such as `summaryVariant`
   *
   * @example
   * ```ts
   * const roleAndVariant = this.resolveRoleAndVariant('rating', this.#name, options, this.#options)
   * ```
   */
  protected resolveRoleAndVariant<Kind extends Field['kind']>(
    kind: Kind,
    name: string,
    options: FieldNodeOptions,
    variantOptions: Record<string, unknown>
  ): GetFieldRoleAndVariantFor<Kind> {
    const role = this.#pickRole(kind, options)
    const entry = remappers.getOrFail(role, kind, name)
    const configuredVariant = variantOptions[`${role}Variant`]
    const variant = typeof configuredVariant === 'string' ? configuredVariant : entry.defaultVariant
    const roleAndVariant = variant === undefined ? { role } : { role, variant }

    /**
     * Avoid building log arguments for every field when debugging is off.
     */
    if (debug.enabled) {
      this.#logRoleAndVariant(kind, name, options, role, {
        name: variant,
        isConfigured: typeof configuredVariant === 'string',
      })
    }

    /**
     * The role is a string. The variant can be undefined. The registry checks the
     * default variant for this role and kind, and the builder checks explicit
     * variants when the field is declared.
     */
    return roleAndVariant as GetFieldRoleAndVariantFor<Kind>
  }

  /**
   * Log whether the field uses a fallback role and where the variant came from.
   */
  #logRoleAndVariant(
    kind: string,
    name: string,
    options: FieldNodeOptions,
    role: FieldRole,
    variant: { name: string | undefined; isConfigured: boolean }
  ): void {
    const variantText =
      variant.name === undefined
        ? 'no variant'
        : variant.isConfigured
          ? `variant "${variant.name}" from "${role}Variant"`
          : `the default variant "${variant.name}"`

    /**
     * The requested role has no remapper for this field kind.
     */
    if (role !== options.role) {
      debug(
        'field "%s" (%s) uses fallback role "%s" and %s (no remapper for role "%s")',
        name,
        kind,
        role,
        variantText,
        options.role
      )
      return
    }

    debug('field "%s" of kind "%s" uses role "%s" and %s', name, kind, role, variantText)
  }

  /**
   * Use the fallback role only when it has a remapper for this kind and the
   * requested role does not. Keep the requested role if both lookups fail so
   * the error names the original request.
   */
  #pickRole(kind: string, options: FieldNodeOptions): FieldRole {
    const { role, fallbackRole } = options
    const hasFallbackRemapper =
      fallbackRole !== undefined && remappers.get(fallbackRole, kind) !== null

    /**
     * Prefer the requested role when it supports this field kind.
     */
    if (remappers.get(role, kind) !== null) {
      return role
    }

    /**
     * Keep the requested role when there is no usable fallback.
     */
    if (!hasFallbackRemapper) {
      return role
    }

    return fallbackRole
  }
}
