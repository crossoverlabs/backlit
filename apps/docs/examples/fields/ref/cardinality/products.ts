import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

import { tags } from './tags.ts'

const products = defineResource('products', [
  fields.ref('primaryTag', () => tags, {
    label: 'Primary tag',
    display: 'name',
    // [!code highlight]
    cardinality: 'one',
  }),
  fields.ref('tags', () => tags, {
    label: 'Tags',
    display: 'name',
    // [!code highlight]
    cardinality: 'many',
  }),
])

products.view('detail').use(() =>
  blocks
    .datalist({
      primaryTag: { name: 'Lighting' },
      tags: [{ name: 'Lighting' }, { name: 'Home' }],
    })
    .setFields(products.pick('primaryTag', 'tags'))
)

export default products
