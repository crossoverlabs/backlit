import { definePaginator, defineResource, fields, section, table, zone } from '@backlit/sdk'
import { store } from '../runtime.ts'
import { dateField } from './shared.ts'
const resource = defineResource('activity', [])
const paginator = definePaginator({ perPage: 25 })
resource.view('list', (_ctx, view) => {
  view.setTitle('Activity')
  return zone('live', { paginator }, (ctx, block) => {
    const { paginator } = ctx.parse(block)
    const { rows, total } = store.activity(paginator.values.page)
    return section('Operator activity')
      .setDescription(
        'Actions from this local dashboard. BullMQ events appear on queue and job pages.'
      )
      .setContent([
        table(rows)
          .setFields([
            dateField('created', 'Time'),
            fields.text('queue', { label: 'Queue' }),
            fields.text('target', { label: 'Target' }),
            fields.text('action', { label: 'Action' }),
            fields.text('outcome', { label: 'Result' }),
            fields.text('detail', { label: 'Detail' }),
          ])
          .setPaginator(block.state.paginator, { total }),
      ])
  })
})
export default resource
