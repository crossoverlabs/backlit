import { defineApp } from '@backlit/sdk'

// [!code highlight]
export const app = defineApp({
  preferences: { title: 'Orders' },
  middleware: [
    () => import('./demo_user.ts'),
    () => import('./maintenance.ts'),
  ],
  areas: {
    sales: {
      label: 'Sales',
      resources: { orders: () => import('./orders.ts') },
      navigation: [
        {
          label: 'Orders',
          resource: 'orders',
          view: 'list',
        },
      ],
    },
  },
})
