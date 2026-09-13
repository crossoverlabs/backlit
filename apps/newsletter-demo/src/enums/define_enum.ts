type EnumOption = { value: string; label: string }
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
