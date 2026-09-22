import {
  blocks,
  defineFilters,
  definePaginator,
  defineResource,
  defineSorter,
  fields,
  filters,
} from '@backlit/sdk'

import { agentRole } from '../enums/main.ts'
import { repositories } from '../container.ts'

/** The agency staff. Admins manage them under settings. */
const agents = defineResource('agents', [
  fields.text('id', { label: 'ID' }),
  fields.text('name', { label: 'Name' }),
  fields.text('email', { label: 'Email', format: 'email' }),
  fields.text('phone', { label: 'Phone', format: 'phone' }),
  fields.enum('role', agentRole.options, { label: 'Role', displayVariant: 'badge' }),
  fields.boolean('active', { label: 'Active' }),
])

/** The active agents as a closed list, for assignment pickers. */
export const agentsLookup = agents.lookup('options').use(async (_, lookup) =>
  lookup.setFields(agents.pick('id', 'name')).withData(await repositories.agents.options()))

const listFilters = defineFilters([
  filters.text('search').setLabel('Search'),
  filters.select('role', agentRole.options).setLabel('Role'),
])

const listSorter = defineSorter({ columns: agents.pick('name', 'email', 'role') })
const listPaginator = definePaginator({ perPage: 25 })

agents.view(
  'list',
  { filters: listFilters, sorter: listSorter, paginator: listPaginator }).use(async (ctx, view) => {
    view.setTitle('Agents').setDescription(`Signed in as ${ctx.agent.name}.`)

    const { filters: applied, sorter, paginator } = ctx.parse(view)
    const { rows, total } = await repositories.agents.list({
      where: {
        ...(applied.search === undefined ? {} : { search: applied.search }),
        ...(applied.role === undefined ? {} : { role: applied.role }),
      },
      sort: sorter,
      ...paginator,
    })

    return blocks
      .panel([
        blocks
          .table(rows)
          .setFields(agents.pick('name', 'email', 'phone', 'role', 'active'))
          .setSorter(view.state.sorter)
          .setPaginator(view.state.paginator, { total }),
      ])
      .setTitle('Staff', { icon: 'teams' })
      .setDescription(`${total} agents`)
      .setFilters(view.state.filters)
  })

export default agents
