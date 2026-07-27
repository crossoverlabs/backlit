import { defineApp } from '@backlit/sdk'

/**
 * The Backlit commerce app. It registers the product, order and customer
 * resources behind lazy loaders and declares the navigation. Nothing here
 * imports a resource — that happens on the first request for one of its views.
 */
export const app = defineApp({
  preferences: { title: 'Backlit Commerce' },
  resources: {
    products: () => import('./resources/products.ts'),
    categories: () => import('./resources/categories.ts'),
    orders: () => import('./resources/orders.ts'),
    customers: () => import('./resources/customers.ts'),
  },
  navigation: [
    { label: 'Overview', resource: 'orders', view: 'overview', icon: 'insights' },
    { label: 'Products', resource: 'products', view: 'list', icon: 'products' },
    { label: 'Categories', resource: 'categories', view: 'list', icon: 'categories' },
    { label: 'Orders', resource: 'orders', view: 'list', icon: 'orders' },
    { label: 'Customers', resource: 'customers', view: 'list', icon: 'customers' },
  ],
})
