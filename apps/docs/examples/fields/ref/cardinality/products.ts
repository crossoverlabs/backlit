import {
  datalist,
  defineResource,
  fields,
} from '@backlit/sdk'

import { tags } from './tags.ts'

const products = defineResource('products', [
  fields
    .ref('primaryTag', {
      to: () => tags,
      displayKey: 'name',
    })
    .useLabel('Primary tag')
    // [!code highlight]
    .useCardinality('one'),
  fields
    .ref('tags', { to: () => tags, displayKey: 'name' })
    .useLabel('Tags')
    // [!code highlight]
    .useCardinality('many'),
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
