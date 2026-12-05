import { builtinRemappers, remappers } from '@backlit/sdk'

remappers.registerRole('print', {
  boolean: {
    // Normalize printed booleans the same way as in the summary role.
    remap: builtinRemappers.summary.boolean.remap,
    defaultVariant: 'yes_no',
  },
})
