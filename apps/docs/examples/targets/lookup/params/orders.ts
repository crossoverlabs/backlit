import {
  blocks,
  defineResource,
  fields,
  optionsVia,
} from '@backlit/sdk'
import { z } from 'zod'

import { countries, countryPicker } from './countries.ts'
import { states, statePicker } from './states.ts'

const country = fields.ref('country', () => countries, {
  label: 'Country',
  display: 'name',
  inputVariant: optionsVia(countryPicker, {
    value: 'code',
    label: 'name',
  }),
})

// [!code highlight:8]
const state = fields.ref('state', () => states, {
  label: 'State',
  display: 'name',
  inputVariant: optionsVia(statePicker, [country], {
    value: 'code',
    label: 'name',
  }),
})

const orders = defineResource('orders', [country, state])

const placeOrder = orders
  .action(
    'place',
    z.object({ country: z.string(), state: z.string() })
  )
  .use(() => {})

orders.view('create').use(() => {
  const formBuilder = blocks.form(placeOrder)

  return formBuilder.setContent([
    formBuilder.fields(...orders.pick('country', 'state')),
  ])
})

export default orders
