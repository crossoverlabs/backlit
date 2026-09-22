import { defineResource, fields } from '@backlit/sdk'

const STATES = [
  { code: 'CA', name: 'California', country: 'US' },
  { code: 'NY', name: 'New York', country: 'US' },
  { code: 'ON', name: 'Ontario', country: 'CA' },
]

export const states = defineResource('states', [
  fields.text('code'),
  fields.text('name', { label: 'Name' }),
])

// [!code highlight:13]
export const statePicker = states
  .lookup('byCountry', { params: ['country'] })
  .use((ctx, lookup) =>
    lookup
      .setFields(states.pick('code', 'name'))
      .withData(
        STATES.filter(
          (state) =>
            state.country === ctx.paramValues.country
        )
      )
  )
