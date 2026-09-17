import { E_UNKNOWN_ENUM_VALUE } from '../errors.ts'
import type { DomainEnum, DomainEnumOptions, ExtractEnumValues } from '../types.ts'

/**
 * Defines one domain enum from its Postgres name and its options. The
 * `const` type parameters keep the literal types, so `values` is a literal
 * tuple for `pgEnum` and `z.enum`, and `options` is a literal tuple for
 * `fields.enum`.
 */
export function defineEnum<const Name extends string, const Options extends DomainEnumOptions>(
  name: Name,
  options: Options
): DomainEnum<Name, Options> {
  const values = options.map((option) => option.value) as ExtractEnumValues<Options>
  const labels = new Map(options.map((option) => [option.value, option.label]))

  return {
    name,
    options,
    values,
    label(value) {
      const label = labels.get(value)
      if (label === undefined) {
        throw new E_UNKNOWN_ENUM_VALUE([name, value])
      }
      return label
    },
    is(value): value is Options[number]['value'] {
      return typeof value === 'string' && labels.has(value)
    },
  }
}
