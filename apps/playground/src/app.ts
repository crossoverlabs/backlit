import { defineApp } from '@backlit/sdk'

/**
 * The Backlit app. It registers the users resource behind a lazy loader and
 * declares the navigation. Nothing here imports the resource — that happens on
 * the first request for one of its views.
 */
export const app = defineApp({
  preferences: { title: 'Backlit Playground' },
  resources: {
    users: () => import('./resources/users.ts'),
  },
  navigation: [{ label: 'Users', resource: 'users', view: 'list' }],
})
