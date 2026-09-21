import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { randomUUID } from 'node:crypto'

export type Metric = 'backlog' | 'failure_rate' | 'active_duration' | 'no_workers' | 'redis_down'
export type Rule = {
  id: string
  name: string
  queue: string
  metric: Metric
  threshold: number
  recovery: number
  duration: number
  window: number
  repeat: number
  severity: 'warning' | 'critical'
  enabled: number
  pending: number | null
}
export type Incident = {
  id: string
  ruleId: string
  name: string
  queue: string
  severity: string
  status: string
  opened: number
  updated: number
  value: number
  reminders: number
}
export type Activity = {
  id: string
  queue: string
  target: string
  action: string
  outcome: string
  detail: string
  created: number
}

export type JobEvent = {
  eventId: string
  jobId: string
  type: string
  detail: string
  created: number
  payload: Record<string, unknown>
}

export class Store {
  readonly db: DatabaseSync
  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
    this.db = new DatabaseSync(path)
    this.db.exec(`PRAGMA journal_mode=WAL;
      CREATE TABLE IF NOT EXISTS rules (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, queue TEXT NOT NULL, metric TEXT NOT NULL,
        threshold REAL NOT NULL, recovery REAL NOT NULL, duration INTEGER NOT NULL,
        window INTEGER NOT NULL, repeat INTEGER NOT NULL, severity TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1, pending INTEGER);
      CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY, ruleId TEXT NOT NULL, name TEXT NOT NULL, queue TEXT NOT NULL,
        severity TEXT NOT NULL, status TEXT NOT NULL, opened INTEGER NOT NULL,
        updated INTEGER NOT NULL, value REAL NOT NULL, reminders INTEGER NOT NULL DEFAULT 0);
      CREATE UNIQUE INDEX IF NOT EXISTS one_open_incident ON incidents(ruleId) WHERE status IN ('open', 'acknowledged');
      CREATE TABLE IF NOT EXISTS activity (
        id TEXT PRIMARY KEY, queue TEXT NOT NULL, target TEXT NOT NULL, action TEXT NOT NULL,
        outcome TEXT NOT NULL, detail TEXT NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS events (
        queue TEXT NOT NULL, eventId TEXT NOT NULL, jobId TEXT NOT NULL, type TEXT NOT NULL,
        detail TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(queue, eventId));
      CREATE INDEX IF NOT EXISTS events_time ON events(created);
      CREATE TABLE IF NOT EXISTS cursors (queue TEXT PRIMARY KEY, eventId TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS events_job ON events(queue, jobId, created);
      CREATE TABLE IF NOT EXISTS event_gaps (
        queue TEXT NOT NULL, afterId TEXT NOT NULL, beforeId TEXT NOT NULL,
        started INTEGER NOT NULL, ended INTEGER NOT NULL, PRIMARY KEY(queue, afterId, beforeId));
    `)
    const columns = this.db.prepare('PRAGMA table_info(events)').all()
    if (!columns.some((column) => column.name === 'payload')) {
      // Replay retained Redis events once to fill the older collector's omissions.
      this.db.exec(`BEGIN;
        ALTER TABLE events ADD COLUMN payload TEXT NOT NULL DEFAULT '{}';
        DELETE FROM cursors;
        COMMIT;`)
    }
  }
  rules() {
    return this.db.prepare('SELECT * FROM rules ORDER BY name').all() as Rule[]
  }
  saveRule(rule: Omit<Rule, 'pending'>) {
    this.db
      .prepare(
        `INSERT INTO rules (id,name,queue,metric,threshold,recovery,duration,window,repeat,severity,enabled)
      VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,queue=excluded.queue,
      metric=excluded.metric,threshold=excluded.threshold,recovery=excluded.recovery,duration=excluded.duration,
      window=excluded.window,repeat=excluded.repeat,severity=excluded.severity,enabled=excluded.enabled,pending=NULL`
      )
      .run(
        rule.id,
        rule.name,
        rule.queue,
        rule.metric,
        rule.threshold,
        rule.recovery,
        rule.duration,
        rule.window,
        rule.repeat,
        rule.severity,
        rule.enabled
      )
    this.db
      .prepare(
        "UPDATE incidents SET status='closed',updated=? WHERE ruleId=? AND status IN ('open','acknowledged')"
      )
      .run(Date.now(), rule.id)
  }
  toggleRule(id: string) {
    const rule = this.rules().find((r) => r.id === id)
    if (!rule) throw new Error('The alert rule no longer exists.')
    this.saveRule({ ...rule, enabled: rule.enabled ? 0 : 1 })
  }
  evaluate(rule: Rule, value: number | null, now = Date.now()) {
    const incident = this.db
      .prepare("SELECT * FROM incidents WHERE ruleId=? AND status IN ('open','acknowledged')")
      .get(rule.id) as Incident | undefined
    if (!rule.enabled || value === null) {
      this.db.prepare('UPDATE rules SET pending=NULL WHERE id=?').run(rule.id)
      return
    }
    if (incident) {
      if (value <= rule.recovery) {
        this.db
          .prepare("UPDATE incidents SET status='resolved',updated=?,value=? WHERE id=?")
          .run(now, value, incident.id)
      } else if (incident.status === 'open' && now - incident.updated >= rule.repeat * 1000) {
        this.db
          .prepare('UPDATE incidents SET updated=?,value=?,reminders=reminders+1 WHERE id=?')
          .run(now, value, incident.id)
      }
      return
    }
    if (value <= rule.threshold) {
      this.db.prepare('UPDATE rules SET pending=NULL WHERE id=?').run(rule.id)
      return
    }
    const pending = rule.pending ?? now
    this.db.prepare('UPDATE rules SET pending=? WHERE id=?').run(pending, rule.id)
    if (now - pending >= rule.duration * 1000) {
      this.db
        .prepare('INSERT INTO incidents VALUES (?,?,?,?,?,?,?,?,?,0)')
        .run(randomUUID(), rule.id, rule.name, rule.queue, rule.severity, 'open', now, now, value)
      this.db.prepare('UPDATE rules SET pending=NULL WHERE id=?').run(rule.id)
    }
  }
  acknowledge(id: string) {
    const result = this.db
      .prepare("UPDATE incidents SET status='acknowledged',updated=? WHERE id=? AND status='open'")
      .run(Date.now(), id)
    if (!result.changes) throw new Error('This incident is no longer open. Refresh the page.')
  }
  resetPending() {
    this.db.prepare('UPDATE rules SET pending=NULL').run()
  }
  openIncidents() {
    return this.db
      .prepare(
        "SELECT * FROM incidents WHERE status IN ('open','acknowledged') ORDER BY opened DESC"
      )
      .all() as Incident[]
  }
  incidents(limit = 100) {
    return this.db
      .prepare('SELECT * FROM incidents ORDER BY opened DESC LIMIT ?')
      .all(limit) as Incident[]
  }
  log(queue: string, target: string, action: string, outcome: string, detail = '') {
    this.db
      .prepare('INSERT INTO activity VALUES (?,?,?,?,?,?,?)')
      .run(randomUUID(), queue, target, action, outcome, detail, Date.now())
  }
  activity(page: number, size = 25) {
    return {
      rows: this.db
        .prepare('SELECT * FROM activity ORDER BY created DESC LIMIT ? OFFSET ?')
        .all(size, (page - 1) * size) as Activity[],
      total: Number(this.db.prepare('SELECT count(*) AS n FROM activity').get()!.n),
    }
  }
  event(
    queue: string,
    eventId: string,
    jobId: string,
    type: string,
    detail: string,
    payload: Record<string, unknown> = {}
  ) {
    this.db.exec('BEGIN')
    try {
      this.db
        .prepare(
          `INSERT INTO events (queue,eventId,jobId,type,detail,created,payload)
          VALUES (?,?,?,?,?,?,?) ON CONFLICT(queue,eventId) DO UPDATE SET
          detail=excluded.detail,payload=excluded.payload`
        )
        .run(
          queue,
          eventId,
          jobId,
          type,
          detail,
          Number(eventId.split('-')[0]),
          JSON.stringify(payload)
        )
      this.db
        .prepare(
          `INSERT INTO cursors VALUES (?,?) ON CONFLICT(queue) DO UPDATE SET eventId=excluded.eventId
          WHERE CAST(excluded.eventId AS INTEGER)>CAST(cursors.eventId AS INTEGER)
          OR (CAST(excluded.eventId AS INTEGER)=CAST(cursors.eventId AS INTEGER)
          AND CAST(substr(excluded.eventId,instr(excluded.eventId,'-')+1) AS INTEGER)>
          CAST(substr(cursors.eventId,instr(cursors.eventId,'-')+1) AS INTEGER))`
        )
        .run(queue, eventId)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }
  cursor(queue: string) {
    return this.db.prepare('SELECT eventId FROM cursors WHERE queue=?').get(queue)?.eventId as
      string | undefined
  }
  events(queue: string, jobId?: string) {
    const query = jobId
      ? 'SELECT * FROM events WHERE queue=? AND jobId=? ORDER BY created DESC LIMIT 50'
      : 'SELECT * FROM events WHERE queue=? ORDER BY created DESC LIMIT 30'
    return this.db.prepare(query).all(...(jobId ? [queue, jobId] : [queue])) as {
      jobId: string
      type: string
      detail: string
      created: number
    }[]
  }
  jobEvents(queue: string, jobId: string): JobEvent[] {
    const rows = this.db
      .prepare(
        `SELECT eventId,jobId,type,detail,created,payload FROM events
      WHERE queue=? AND jobId=? ORDER BY created,
      CAST(substr(eventId,instr(eventId,'-')+1) AS INTEGER)`
      )
      .all(queue, jobId)
    return rows.map((row) => ({ ...row, payload: JSON.parse(row.payload as string) })) as JobEvent[]
  }
  recordEventGap(queue: string, afterId: string, beforeId: string) {
    this.db
      .prepare('INSERT OR IGNORE INTO event_gaps VALUES (?,?,?,?,?)')
      .run(queue, afterId, beforeId, Number(afterId.split('-')[0]), Number(beforeId.split('-')[0]))
  }
  eventGaps(queue: string, start: number, end: number) {
    return this.db
      .prepare(
        'SELECT started,ended FROM event_gaps WHERE queue=? AND started<=? AND ended>=? ORDER BY started'
      )
      .all(queue, end, start) as { started: number; ended: number }[]
  }
  terminalCounts(queue: string, since: number) {
    const row = this.db
      .prepare(
        `SELECT sum(type='completed') AS completed, sum(type='failed' AND detail NOT LIKE 'Cancelled:%') AS failed
      FROM events WHERE queue=? AND created>=?`
      )
      .get(queue, since)!
    return { completed: Number(row.completed ?? 0), failed: Number(row.failed ?? 0) }
  }
  history(queue?: string) {
    return this.db
      .prepare(
        `SELECT (created / 60000) * 60000 AS time, sum(type='completed') AS completed,
      sum(type='failed' AND detail NOT LIKE 'Cancelled:%') AS failed FROM events
      WHERE created>=? AND type IN ('completed','failed') ${queue ? 'AND queue=?' : ''} GROUP BY time ORDER BY time`
      )
      .all(...(queue ? [Date.now() - 1800000, queue] : [Date.now() - 1800000])) as {
      time: number
      completed: number
      failed: number
    }[]
  }
  close() {
    this.db.close()
  }
}
