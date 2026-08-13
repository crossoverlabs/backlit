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
    .setLabel('Primary tag')
    // [!code highlight]
    .setCardinality('one'),
  fields
    .ref('tags', { to: () => tags, displayKey: 'name' })
    .setLabel('Tags')
    // [!code highlight]
    .setCardinality('many'),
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
