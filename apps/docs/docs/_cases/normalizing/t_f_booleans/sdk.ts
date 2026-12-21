import { builtinRemappers, remappers } from '@usebacklit/sdk'

/** The database driver returns booleans as "t" or "f". */
const STORED_BOOLEANS = new Map<string, boolean>([
  ['t', true],
  ['f', false],
])

/** Normalizes "t" and "f" to booleans, and leaves all other values for the built-in remapper. */
function fromDriver(value: unknown): unknown {
  return typeof value === 'string' ? (STORED_BOOLEANS.get(value) ?? value) : value
}

remappers.registerRemappers('summary', {
  boolean: {
    ...builtinRemappers.summary.boolean,
    remap: (value, ...rest) => builtinRemappers.summary.boolean.remap(fromDriver(value), ...rest),
  },
})

remappers.registerRemappers('detail', {
  boolean: {
    ...builtinRemappers.detail.boolean,
    remap: (value, ...rest) => builtinRemappers.detail.boolean.remap(fromDriver(value), ...rest),
  },
})

remappers.registerRemappers('input', {
  boolean: {
    ...builtinRemappers.input.boolean,
    remap: (value, ...rest) => builtinRemappers.input.boolean.remap(fromDriver(value), ...rest),
  },
})
