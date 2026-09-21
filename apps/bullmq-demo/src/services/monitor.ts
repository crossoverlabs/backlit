import type { QueueService, Snapshot } from './queues.ts'
import type { Rule, Store } from './store.ts'

export function ruleValue(
  rule: Rule,
  snapshot: Snapshot,
  store: Store,
  observedSince: number,
  now = Date.now()
): number | null {
  if (rule.metric === 'redis_down') return snapshot.online ? 0 : 1
  if (!snapshot.online) return null
  switch (rule.metric) {
    case 'backlog':
      return snapshot.waiting
    case 'active_duration':
      return snapshot.oldestActive
    case 'no_workers':
      return snapshot.waiting > 0 && !snapshot.paused && snapshot.workers === 0 ? 1 : 0
    case 'failure_rate': {
      // Do not classify a partial observation window as healthy.
      if (now - observedSince < rule.window * 1000) return null
      const counts = store.terminalCounts(rule.queue, now - rule.window * 1000)
      const total = counts.completed + counts.failed
      return total === 0 ? null : (counts.failed / total) * 100
    }
  }
}

export class Monitor {
  private timer: ReturnType<typeof setTimeout> | undefined
  private stopped = false
  private running: Promise<void> = Promise.resolve()
  readonly queues: QueueService
  readonly store: Store
  constructor(queues: QueueService, store: Store) {
    this.queues = queues
    this.store = store
  }
  async tick() {
    const snapshots = await this.queues.snapshots()
    const now = Date.now()
    if (snapshots.some((snapshot) => !snapshot.online)) this.queues.observedSince = now
    for (const rule of this.store.rules()) {
      const snapshot = snapshots.find((s) => s.name === rule.queue)
      if (snapshot)
        this.store.evaluate(
          rule,
          ruleValue(rule, snapshot, this.store, this.queues.observedSince, now),
          now
        )
    }
  }
  start() {
    this.store.resetPending()
    const run = () => {
      this.running = this.tick()
        .catch((error) => console.error('Monitor failed:', error))
        .finally(() => {
          if (!this.stopped) this.timer = setTimeout(run, 5000)
        })
    }
    run()
  }
  async stop() {
    this.stopped = true
    clearTimeout(this.timer)
    await this.running
  }
}
