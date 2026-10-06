import { fileURLToPath } from 'node:url'

export const redisUrl = process.env.REDIS_URL ?? 'redis://127.0.0.1:6379'
export const prefix = process.env.BULLMQ_PREFIX ?? 'backlit-demo'
export const databasePath =
  process.env.DATABASE_PATH ?? fileURLToPath(new URL('../.data/operations.sqlite', import.meta.url))
export const queueDefinitions = [
  { name: 'emails', description: 'Simulated email delivery', concurrency: 1 },
] as const

export function cancellationKey(queue: string, id: string, started: number, namespace = prefix) {
  return `${namespace}:control:${queue}:${id}:${started}`
}
