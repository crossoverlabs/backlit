/*
 * @usebacklit/sdk
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { FieldRole } from '@usebacklit/protocol'

import { E_MISSING_FIELD_REMAPPER } from '../errors.ts'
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
   * It throws when the kind has a remapper in neither role, because the block
   * cannot emit the field.
   */
  protected resolveRoleAndVariant(
    kind: string,
    name: string,
    options: FieldNodeOptions,
    variantOptions: Record<string, unknown>
  ): { role: FieldRole; variant?: string } {
    const roles =
      options.fallbackRole === undefined ? [options.role] : [options.role, options.fallbackRole]

    for (const role of roles) {
      const entry = remappers.get(role, kind)
      if (entry === undefined) {
        continue
      }

      const chosen = variantOptions[`${role}Variant`]
      const variant = typeof chosen === 'string' ? chosen : entry.defaultVariant
      return variant === undefined ? { role } : { role, variant }
    }

    throw new E_MISSING_FIELD_REMAPPER([options.role, kind, name])
  }
}
