import { databasePath } from './config.ts'
import { Store } from './services/store.ts'
import { QueueService } from './services/queues.ts'
import { Monitor } from './services/monitor.ts'

export const store = new Store(databasePath)
export const queues = new QueueService(store)
export const monitor = new Monitor(queues, store)
