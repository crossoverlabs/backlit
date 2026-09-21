import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Store } from '../src/services/store.ts'
import { jobTimeline } from '../src/services/job_timeline.ts'

test('event storage keeps all events, orders stream sequences numerically, and never moves the cursor backwards', () => {
  const store = new Store(':memory:')
  try {
    for (let i = 60; i >= 0; i--) {
      store.event('emails', `1000-${i}`, 'job', 'active', '', { jobId: 'job', prev: 'waiting' })
    }
    store.event('emails', '1000-10', 'job', 'active', '', { jobId: 'job', prev: 'waiting' })
    const events = store.jobEvents('emails', 'job')
    assert.equal(events.length, 61)
    assert.equal(events[2]!.eventId, '1000-2')
    assert.equal(events[10]!.eventId, '1000-10')
    assert.equal(events[60]!.eventId, '1000-60')
    assert.equal(store.cursor('emails'), '1000-60')
    assert.equal(events[0]!.payload.prev, 'waiting')
    const longError = 'failure '.repeat(1000)
    store.event('emails', '1001-0', 'job', 'failed', longError, { failedReason: longError })
    assert.equal(store.jobEvents('emails', 'job').at(-1)!.detail, longError)
  } finally {
    store.close()
  }
})

test('event and checkpoint commits are atomic', () => {
  const store = new Store(':memory:')
  try {
    store.event('emails', '1000-0', 'job', 'added', '')
    store.db.exec(`CREATE TRIGGER reject_cursor BEFORE UPDATE ON cursors
      BEGIN SELECT RAISE(ABORT, 'checkpoint failure'); END;`)
    assert.throws(() => store.event('emails', '1000-1', 'job', 'active', ''), /checkpoint failure/)
    assert.equal(store.jobEvents('emails', 'job').length, 1)
    assert.equal(store.cursor('emails'), '1000-0')
  } finally {
    store.close()
  }
})

test('legacy migration preserves saved events and replays retained stream history once', () => {
  const directory = mkdtempSync(join(tmpdir(), 'backlit-event-migration-'))
  const path = join(directory, 'events.sqlite')
  try {
    const old = new DatabaseSync(path)
    old.exec(`CREATE TABLE events (queue TEXT, eventId TEXT, jobId TEXT, type TEXT, detail TEXT,
      created INTEGER, PRIMARY KEY(queue,eventId));
      CREATE TABLE cursors(queue TEXT PRIMARY KEY,eventId TEXT);
      INSERT INTO events VALUES ('emails','1000-1','job','active','',1000);
      INSERT INTO cursors VALUES ('emails','1000-1');`)
    old.close()
    let store = new Store(path)
    assert.equal(store.cursor('emails'), undefined)
    assert.equal(store.jobEvents('emails', 'job').length, 1)
    store.event('emails', '1000-0', 'job', 'added', '', { jobId: 'job' })
    store.event('emails', '1000-1', 'job', 'active', '', { prev: 'waiting' })
    store.close()
    store = new Store(path)
    assert.equal(store.cursor('emails'), '1000-1')
    assert.equal(store.jobEvents('emails', 'job').length, 2)
    assert.equal(store.jobEvents('emails', 'job')[1]!.payload.prev, 'waiting')
    store.close()
  } finally {
    rmSync(directory, { recursive: true })
  }
})

test('timeline shows actual retry transitions without inventing failed attempts or old attempt counts', () => {
  const store = new Store(':memory:')
  try {
    const sequence = [
      ['added', {}],
      ['waiting', {}],
      ['active', { prev: 'waiting' }],
      ['progress', { data: 10 }],
      ['delayed', { delay: 2000 }],
      ['waiting', { prev: 'delayed' }],
      ['active', {}],
      ['failed', { failedReason: 'delivery failed' }],
      ['retries-exhausted', { attemptsMade: '2' }],
      ['waiting', { prev: 'failed' }],
      ['active', {}],
      ['completed', {}],
    ] as const
    sequence.forEach(([type, payload], index) =>
      store.event(
        'emails',
        `1000-${index}`,
        'job',
        type,
        type === 'failed' ? 'delivery failed' : '',
        payload
      )
    )
    const rows = jobTimeline(store.jobEvents('emails', 'job'), { state: 'completed', attempts: 3 })
    assert.equal(rows.filter((row) => row.type === 'active').length, 3)
    assert.equal(rows.filter((row) => row.type === 'failed').length, 1)
    assert.equal(rows.find((row) => row.type === 'delayed')!.due, 2000)
    assert.equal(rows.find((row) => row.type === 'failed')!.detail, 'delivery failed')
    assert.equal(rows.find((row) => row.type === 'failed')!.attempts, '')
    assert.equal(rows.find((row) => row.type === 'retries-exhausted')!.attempts, '2 attempts')
    assert.equal(rows.filter((row) => row.type === 'requeued').length, 1)
    assert.equal(rows.at(-1)!.attempts, '3 attempts')
    assert.ok(!rows.some((row) => row.type === 'progress'))
  } finally {
    store.close()
  }
})
