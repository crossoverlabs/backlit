import { defineApp } from '@backlit/sdk'
import calendar from '@backlit/calendar'

/**
 * The Backlit commerce app. It registers the product, order and customer
 * resources behind lazy loaders and declares the navigation. Nothing here
 * imports a resource — that happens on the first request for one of its views.
 *
 * The calendar is an extension, and this line is the whole of installing it on
 * the server. It runs as the app is built, which is before any resource module
 * does, so `bookings` can be written against a node Backlit has never heard of.
 */
export const app = defineApp({
  extensions: [calendar],
  preferences: {
    title: 'Backlit Commerce',
    logo: '/logo.svg',
    colors: { primary: 'oklch(0.55 0.18 265)', accent: 'oklch(0.76 0.14 85)' },
  },
  areas: {
    main: {
      resources: {
        products: () => import('./resources/products.ts'),
        categories: () => import('./resources/categories.ts'),
        orders: () => import('./resources/orders.ts'),
        customers: () => import('./resources/customers.ts'),
        bookings: () => import('./resources/bookings.ts'),
      },
      navigation: [
        { label: 'Overview', resource: 'orders', view: 'overview', icon: 'insights' },
        { label: 'Bookings', resource: 'bookings', view: 'calendar', icon: 'bookings' },
        { label: 'Products', resource: 'products', view: 'list', icon: 'products' },
        { label: 'Categories', resource: 'categories', view: 'list', icon: 'categories' },
        { label: 'Orders', resource: 'orders', view: 'list', icon: 'orders' },
        { label: 'Order detail', resource: 'orders', view: 'detail', icon: 'orders' },
        { label: 'Customers', resource: 'customers', view: 'list', icon: 'customers' },
        { label: 'New customer', resource: 'customers', view: 'create', icon: 'customers' },
      ],
    },
    settings: {
      resources: {
        preferences: () => import('./resources/preferences.ts'),
      },
      navigation: [{ label: 'Preferences', resource: 'preferences', view: 'list' }],
    },
  },
})
