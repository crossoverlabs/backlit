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
      gift: z.boolean(),
      note: z.string().optional(),
      approved: z.boolean(),
    })
  )
  .use(() => {})
// [!code highlight]
orders.view('create').use(() => {
  const editor = blocks.form(save)
  return editor
    .setContent([
      editor.fields(
        fields.boolean('gift'),
        fields
          .text('note')
          .revealWhen(editor.when('gift').equals(true)),
        fields
          .boolean('approved')
          .enableWhen(editor.when('note').isFilled())
      ),
    ])
    .withInitialData({
      gift: true,
      note: 'Happy birthday',
      approved: false,
    })
})
export default orders
