import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Store, type Rule } from '../src/services/store.ts'
import { ruleValue } from '../src/services/monitor.ts'
import type { Snapshot } from '../src/services/queues.ts'

const rule: Omit<Rule, 'pending'> = {
  id: 'backlog',
  name: 'Backlog',
  queue: 'emails',
  metric: 'backlog',
  threshold: 10,
  recovery: 5,
  duration: 10,
  window: 60,
  repeat: 30,
  severity: 'warning',
  enabled: 1,
}
function evaluate(store: Store, value: number | null, time: number) {
  store.evaluate(store.rules()[0]!, value, time)
}
test('incidents require a sustained breach, survive restart, and recover once', () => {
  const directory = mkdtempSync(join(tmpdir(), 'backlit-alerts-'))
  const path = join(directory, 'test.sqlite')
  let store = new Store(path)
  try {
    store.saveRule(rule)
    evaluate(store, 12, 1000)
    evaluate(store, 12, 10000)
    assert.equal(store.incidents().length, 0)
    evaluate(store, 12, 11000)
    assert.equal(store.incidents().length, 1)
    store.close()
    store = new Store(path)
    evaluate(store, 12, 20000)
    assert.equal(store.incidents().length, 1)
    evaluate(store, 12, 41000)
    assert.equal(store.incidents()[0]!.reminders, 1)
    store.acknowledge(store.incidents()[0]!.id)
    evaluate(store, 12, Date.now() + 100000)
    assert.equal(store.incidents()[0]!.reminders, 1)
    evaluate(store, 5, Date.now() + 200000)
    assert.equal(store.incidents()[0]!.status, 'resolved')
    evaluate(store, 12, Date.now() + 300000)
    assert.equal(store.incidents().length, 1)
  } finally {
    store.close()
    rmSync(directory, { recursive: true })
  }
})
test('unknown data resets a pending breach and never resolves an open incident', () => {
  const store = new Store(':memory:')
  try {
    store.saveRule(rule)
    evaluate(store, 12, 1000)
    evaluate(store, null, 9000)
    evaluate(store, 12, 12000)
    assert.equal(store.incidents().length, 0)
    evaluate(store, 12, 22000)
    evaluate(store, null, 30000)
    assert.equal(store.incidents()[0]!.status, 'open')
  } finally {
    store.close()
  }
})
test('disabling a rule closes its current incident', () => {
  const store = new Store(':memory:')
  try {
    store.saveRule({ ...rule, duration: 0 })
    evaluate(store, 12, 1000)
    store.toggleRule(rule.id)
    assert.equal(store.rules()[0]!.enabled, 0)
    assert.equal(store.incidents()[0]!.status, 'closed')
  } finally {
    store.close()
  }
})
test('event replay does not duplicate failures; cancellations are excluded', () => {
  const store = new Store(':memory:')
  try {
    store.event('emails', '1000-0', '1', 'failed', 'Test failure')
    store.event('emails', '1000-0', '1', 'failed', 'Test failure')
    store.event('emails', '1001-0', '2', 'failed', 'Cancelled: operator requested cancellation')
    store.event('emails', '1002-0', '3', 'completed', '')
    assert.deepEqual(store.terminalCounts('emails', 0), { completed: 1, failed: 1 })
    assert.equal(store.cursor('emails'), '1002-0')
  } finally {
    store.close()
  }
})
test('failure rates require a complete observation window; outage is unknown for queue metrics', () => {
  const store = new Store(':memory:')
  const snapshot: Snapshot = {
    name: 'emails',
    description: '',
    online: true,
    paused: false,
    waiting: 2,
    active: 0,
    delayed: 0,
    completed: 0,
    failed: 0,
    workers: 0,
    concurrency: null,
    max: null,
    duration: null,
    oldestActive: 0,
    updated: 100000,
  }
  const full = { ...rule, pending: null, metric: 'failure_rate' as const }
  try {
    store.event('emails', '90000-0', '1', 'failed', 'Test failure')
    assert.equal(ruleValue(full, snapshot, store, 90000, 100000), null)
    assert.equal(ruleValue(full, snapshot, store, 0, 100000), 100)
    assert.equal(
      ruleValue({ ...full, metric: 'backlog' }, { ...snapshot, online: false }, store, 0, 100000),
      null
    )
    assert.equal(
      ruleValue(
        { ...full, metric: 'redis_down' },
        { ...snapshot, online: false },
        store,
        0,
        100000
      ),
      1
    )
    assert.equal(
      ruleValue({ ...full, metric: 'no_workers' }, { ...snapshot, paused: true }, store, 0, 100000),
      0
    )
  } finally {
    store.close()
  }
})
