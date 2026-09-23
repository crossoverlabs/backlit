import {
  blocks,
  defineResource,
  fields,
} from '@backlit/sdk'

const products = defineResource('products', [
  fields.text('name', { label: 'Name' }),
  // [!code highlight:4]
  fields.image('photoUrl', {
    label: 'Photo',
    alt: 'Product photo',
  }),
])

products.view('detail').use(() =>
  blocks
    .datalist({
      name: 'Field watch',
      photoUrl:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=160',
    })
    .setFields(products.pick('name', 'photoUrl'))
)

export default products
