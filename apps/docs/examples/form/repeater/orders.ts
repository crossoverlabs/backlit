import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'
import { z } from 'zod'
const orders = defineResource('orders', [])
const save = orders
  .action(
    'save',
    z.object({
      lines: z
        .array(
          z.object({
            title: z.string(),
            quantity: z.number(),
            isGift: z.boolean(),
            giftNote: z.string().optional(),
          })
        )
        .min(1)
        .max(5),
    })
  )
  .use(() => {})
// [!code highlight]
orders.view('create').use(() => {
  const editor = blocks.form(save)
  const lines = editor
    .repeater('lines', (row) => [
      fields.text('title'),
      fields.number('quantity'),
      fields.boolean('isGift'),
      fields
        .text('giftNote')
        .revealWhen(row.when('isGift').equals(true)),
    ])
    .peers(['title', 'quantity'])
    .setRowTitle('Line')
    .setLimits({ min: 1, max: 5 })
    .setAddAction({ label: 'Add line' })
    .setRemoveAction({ label: 'Remove line' })
  return editor.setContent([lines]).withInitialData({
    lines: [
      { title: 'Notebook', quantity: 2, isGift: false },
    ],
  })
})
export default orders
