import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { tags } from './tags.ts'

const products = defineResource('products', [
  fields.ref('primaryTag', () => tags, 'name', {
    label: 'Primary tag',
    // [!code highlight]
    cardinality: 'one',
  }),
  fields.ref('tags', () => tags, 'name', {
    label: 'Tags',
    // [!code highlight]
    cardinality: 'many',
  }),
])

products.view('detail', () =>
  datalist()
    .setFields(products.pick('primaryTag', 'tags'))
    .withData({
      primaryTag: { name: 'Lighting' },
      tags: [{ name: 'Lighting' }, { name: 'Home' }],
    })
)

export default products
