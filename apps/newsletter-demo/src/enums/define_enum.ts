import type { Tone } from '@backlit/contract'

// The tone is the option's own ([[0053]]): it says what the value means, and
// the renderer maps it to the theme. An option without one reads neutral.
type EnumOption = { value: string; label: string; tone?: Tone }
type EnumOptions = readonly [EnumOption, ...EnumOption[]]
type ExtractEnumValues<Options extends EnumOptions> = {
  [Index in keyof Options]: Options[Index]['value']
}

/** One object supplies the database values, field options, and value checks. */
export function defineEnum<const Name extends string, const Options extends EnumOptions>(
  name: Name,
  options: Options
) {
  const values = options.map((option) => option.value) as ExtractEnumValues<Options>
  const labels = new Map(options.map((option) => [option.value, option.label]))

  return {
    name,
    options,
    values,
    label(value: Options[number]['value']) {
      const label = labels.get(value)
      if (label === undefined) {
        throw new RangeError(`Enum "${name}" has no value "${value}".`)
      }
      return label
    },
    is(value: unknown): value is Options[number]['value'] {
      return typeof value === 'string' && labels.has(value)
    },
  }
}
