import { defineApp } from '@backlit/sdk'

export const app = defineApp({
  preferences: { title: 'Newsletter' },
  areas: {
    main: {
      resources: {
        newsletters: () => import('./resources/newsletters.ts'),
        subscribers: () => import('./resources/subscribers.ts'),
      },
      navigation: [
        { label: 'Newsletters', resource: 'newsletters', view: 'list', icon: 'orders' },
        { label: 'Subscribers', resource: 'subscribers', view: 'list', icon: 'customers' },
      ],
    },
  },
})
