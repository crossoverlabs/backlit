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
 * The base of every field builder, built-in or added by an app. It picks the
 * role and the variant that a field node carries, so each kind picks them in
 * the same way and its `NODE_FOR` adds only the keys of the kind.
 */
export abstract class FieldBuilder {
  /**
   * Picks the role and the variant of a field node. The role is the role that
   * the block asks for, when the kind has a remapper in it. Otherwise it is
   * the fallback role of the block, when the kind has a remapper in it. The
   * variant is the option of the declaration for that role, such as
   * `summaryVariant`, or else the default variant of the kind in the role.
   *
   * It throws `RuntimeException` when the kind has a remapper in neither
   * role, because the block cannot emit the field. The message names the role
   * that the block asks for.
   *
   * @param kind - The kind of the field
   * @param name - The name of the field, for the message of the error
   * @param options - The role that the block asks for, and its fallback role
   * @param variantOptions - The options of the declaration, which can give a
   * variant for each role, such as `summaryVariant`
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
    const chosen = variantOptions[`${role}Variant`]
    const variant = typeof chosen === 'string' ? chosen : entry.defaultVariant
    const roleAndVariant = variant === undefined ? { role } : { role, variant }

    /**
     * It runs for each field of each call, so the lines are written only
     * when the log is on
     */
    if (debug.enabled) {
      this.#logRoleAndVariant(kind, name, options, role, {
        name: variant,
        isChosen: typeof chosen === 'string',
      })
    }

    /**
     * The registry gives the default variant as a string at run time, and
     * the options of the declaration give the chosen variant as a string.
     * The registration of the kind in the role typed the default variant,
     * and the options type of the builder typed the chosen one, so the pair
     * is a role and a variant of `Kind`.
     */
    return roleAndVariant as GetFieldRoleAndVariantFor<Kind>
  }

  /**
   * Writes the debug line of the role and the variant of a field node. The
   * line says when the role is the fallback role of the block, and whether
   * the variant comes from the declaration or is the default of the kind.
   */
  #logRoleAndVariant(
    kind: string,
    name: string,
    options: FieldNodeOptions,
    role: FieldRole,
    variant: { name: string | undefined; isChosen: boolean }
  ): void {
    const variantText =
      variant.name === undefined
        ? 'no variant'
        : variant.isChosen
          ? `variant "${variant.name}" from "${role}Variant"`
          : `the default variant "${variant.name}"`

    /**
     * The kind has no remapper in the role that the block asks for
     */
    if (role !== options.role) {
      debug(
        'field "%s" of kind "%s" uses the fallback role "%s" and %s, because the kind has no remapper in role "%s"',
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
   * Picks the role of the node. It is the fallback role of the block only
   * when the kind has no remapper in the role that the block asks for, and
   * has one in the fallback role. In each other case it is the role that the
   * block asks for.
   */
  #pickRole(kind: string, options: FieldNodeOptions): FieldRole {
    const { role, fallbackRole } = options
    const hasFallbackRemapper =
      fallbackRole !== undefined && remappers.get(fallbackRole, kind) !== null

    /**
     * The kind has a remapper in the role that the block asks for
     */
    if (remappers.get(role, kind) !== null) {
      return role
    }

    /**
     * The block names no fallback role, or the kind has no remapper in it
     */
    if (!hasFallbackRemapper) {
      return role
    }

    return fallbackRole
  }
}
