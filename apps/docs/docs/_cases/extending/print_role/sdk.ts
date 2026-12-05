import { remappers } from '@backlit/sdk'

remappers.registerRole('print', {
  // Normalize printed booleans the same way as in the summary role.
  boolean: (value, field, record, parent, report) =>
    parent.remapField(field, record, value, 'summary', 'summary', report),
})
