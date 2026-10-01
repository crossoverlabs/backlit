import { defineApp } from '@backlit/sdk'
export const app = defineApp({
  preferences: { title: 'BullMQ operations' },
  middleware: [() => import('./middleware/demo_user.ts')],
  areas: {
    main: {
      label: 'BullMQ',
      resources: {
        overview: () => import('./resources/overview.ts'),
        queues: () => import('./resources/queues.ts'),
        jobs: () => import('./resources/jobs.ts'),
        schedules: () => import('./resources/schedules.ts'),
        alerts: () => import('./resources/alerts.ts'),
        activity: () => import('./resources/activity.ts'),
      },
      navigation: [
        { label: 'Overview', resource: 'overview', view: 'show', icon: 'overview' },
        { label: 'Queues', resource: 'queues', view: 'list', icon: 'queues' },
        { label: 'Schedules', resource: 'schedules', view: 'list', icon: 'calendar' },
        { label: 'Alerts', resource: 'alerts', view: 'list', icon: 'warning' },
        { label: 'Activity', resource: 'activity', view: 'list', icon: 'info' },
      ],
    },
  },
})
