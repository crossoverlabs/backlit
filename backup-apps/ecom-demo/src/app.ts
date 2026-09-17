import { defineApp } from '@backlit/sdk'

/**
 * The demo store on the Olist dataset: ~99k orders, ~33k products and ~96k
 * customers read from Postgres through Drizzle. The purpose of this app is to
 * push Backlit against real data volumes and real data quality.
 */
export const app = defineApp({
  preferences: {
    title: 'Olist Store',
  },
  areas: {
    main: {
      resources: {
        orders: () => import('./resources/orders.ts'),
        customers: () => import('./resources/customers.ts'),
        products: () => import('./resources/products.ts'),
        categories: () => import('./resources/categories.ts'),
        sellers: () => import('./resources/sellers.ts'),
        reviews: () => import('./resources/reviews.ts'),
      },
      navigation: [
        { label: 'Orders', resource: 'orders', view: 'list', icon: 'orders' },
        { label: 'Customers', resource: 'customers', view: 'list', icon: 'customers' },
        { label: 'Products', resource: 'products', view: 'list', icon: 'products' },
        { label: 'Categories', resource: 'categories', view: 'list', icon: 'categories' },
        { label: 'Sellers', resource: 'sellers', view: 'list', icon: 'customers' },
        { label: 'Reviews', resource: 'reviews', view: 'list', icon: 'insights' },
      ],
    },
  },
})
