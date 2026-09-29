/**
 * Data for the job queue screens. The shape follows BullMQ: queues, jobs with
 * the BullMQ states, attempts, a failed reason and a stack trace, and job
 * schedulers with a cron pattern.
 *
 * The data is not made to look clean. It has long names, empty optional
 * values, long error text, a stack trace of 40 lines and a timeline of 200
 * events, as a real queue has after some months in production.
 *
 * All times are relative to `NOW`, so the screens show the same values on
 * every run.
 */

export const NOW = '2026-09-28T14:32:00.000Z'

function minutesAgo(minutes: number): string {
  return new Date(Date.parse(NOW) - minutes * 60_000).toISOString()
}

function minutesFromNow(minutes: number): string {
  return new Date(Date.parse(NOW) + minutes * 60_000).toISOString()
}

/* Queues */

export type QueueState = 'running' | 'paused' | 'rate-limited' | 'no-workers'

export type Queue = {
  name: string
  description: string | null
  state: QueueState
  waiting: number
  active: number
  delayed: number
  prioritized: number
  failed: number
  completed: number
  workers: number
  concurrency: number
  throughputPerMinute: number
  p95DurationMs: number | null
  oldestWaitingAt: string | null
  lastFailureAt: string | null
}

export const queues: Queue[] = [
  {
    name: 'emails:transactional',
    description: 'Password resets, receipts and sign-in links.',
    state: 'running',
    waiting: 12,
    active: 8,
    delayed: 0,
    prioritized: 0,
    failed: 3,
    completed: 1_284_392,
    workers: 4,
    concurrency: 20,
    throughputPerMinute: 412,
    p95DurationMs: 840,
    oldestWaitingAt: minutesAgo(0.2),
    lastFailureAt: minutesAgo(38),
  },
  {
    name: 'webhooks.stripe.deliver',
    description: 'Delivers Stripe events to merchant endpoints, with retries.',
    state: 'running',
    waiting: 1_903,
    active: 64,
    delayed: 11_482,
    prioritized: 0,
    failed: 2_417,
    completed: 38_119_004,
    workers: 16,
    concurrency: 64,
    throughputPerMinute: 3_870,
    p95DurationMs: 12_400,
    oldestWaitingAt: minutesAgo(46),
    lastFailureAt: minutesAgo(0.1),
  },
  {
    name: 'imports:shopify-catalog-sync-for-large-merchants-over-50k-skus',
    description: null,
    state: 'rate-limited',
    waiting: 318,
    active: 2,
    delayed: 0,
    prioritized: 14,
    failed: 97,
    completed: 20_441,
    workers: 2,
    concurrency: 2,
    throughputPerMinute: 3,
    p95DurationMs: 1_812_000,
    oldestWaitingAt: minutesAgo(2_880),
    lastFailureAt: minutesAgo(214),
  },
  {
    name: 'media:transcode-4k',
    description: 'Transcodes uploaded video to HLS in 5 renditions.',
    state: 'running',
    waiting: 41,
    active: 6,
    delayed: 0,
    prioritized: 3,
    failed: 12,
    completed: 88_210,
    workers: 3,
    concurrency: 6,
    throughputPerMinute: 2,
    p95DurationMs: 624_000,
    oldestWaitingAt: minutesAgo(94),
    lastFailureAt: minutesAgo(1_440),
  },
  {
    name: 'billing:invoice-generate',
    description: 'Generates the PDF invoice at the end of each billing cycle.',
    state: 'paused',
    waiting: 6_211,
    active: 0,
    delayed: 0,
    prioritized: 0,
    failed: 0,
    completed: 402_118,
    workers: 2,
    concurrency: 10,
    throughputPerMinute: 0,
    p95DurationMs: 2_100,
    oldestWaitingAt: minutesAgo(190),
    lastFailureAt: null,
  },
  {
    name: 'search-index:reindex-products',
    description: 'Pushes product changes to the search index.',
    state: 'running',
    waiting: 0,
    active: 1,
    delayed: 0,
    prioritized: 0,
    failed: 0,
    completed: 2_918_774,
    workers: 1,
    concurrency: 1,
    throughputPerMinute: 58,
    p95DurationMs: 310,
    oldestWaitingAt: null,
    lastFailureAt: minutesAgo(40_320),
  },
  {
    name: 'reports.export-csv',
    description: 'Exports that a user asked for from the dashboard.',
    state: 'no-workers',
    waiting: 27,
    active: 0,
    delayed: 0,
    prioritized: 0,
    failed: 4,
    completed: 9_312,
    workers: 0,
    concurrency: 4,
    throughputPerMinute: 0,
    p95DurationMs: 48_000,
    oldestWaitingAt: minutesAgo(71),
    lastFailureAt: minutesAgo(2_210),
  },
  {
    name: 'notifications:push-apns',
    description: 'iOS push notifications.',
    state: 'running',
    waiting: 0,
    active: 3,
    delayed: 240,
    prioritized: 0,
    failed: 1_112,
    completed: 5_402_981,
    workers: 2,
    concurrency: 50,
    throughputPerMinute: 920,
    p95DurationMs: 190,
    oldestWaitingAt: null,
    lastFailureAt: minutesAgo(3),
  },
  {
    name: 'notifications:push-fcm',
    description: 'Android push notifications.',
    state: 'running',
    waiting: 4,
    active: 5,
    delayed: 0,
    prioritized: 0,
    failed: 88,
    completed: 3_118_406,
    workers: 2,
    concurrency: 50,
    throughputPerMinute: 640,
    p95DurationMs: 240,
    oldestWaitingAt: minutesAgo(0.1),
    lastFailureAt: minutesAgo(52),
  },
  {
    name: 'cleanup',
    description: null,
    state: 'running',
    waiting: 0,
    active: 0,
    delayed: 1,
    prioritized: 0,
    failed: 0,
    completed: 1_402,
    workers: 1,
    concurrency: 1,
    throughputPerMinute: 0,
    p95DurationMs: 94_000,
    oldestWaitingAt: null,
    lastFailureAt: null,
  },
]

/**
 * A long list of queues for the extreme state: the queues above, then one
 * queue for each tenant and each kind of work, as a platform with one queue
 * per tenant has. Made from a fixed sequence, so every run gives the same
 * rows.
 */
export function manyQueues(count = 140): Queue[] {
  const kinds = ['webhooks.deliver', 'imports:catalog-sync', 'emails:digest', 'reports.export-csv']
  const tenants = [
    'northwind-traders',
    'harbor-and-pine',
    'kestrel-labs',
    'bluefin-logistics-international-freight',
    'oakline-studio',
    'meridian-health-partners',
    'copperleaf',
  ]
  const states: QueueState[] = [
    'running',
    'running',
    'running',
    'running',
    'paused',
    'rate-limited',
    'no-workers',
  ]

  const generated = Array.from({ length: Math.max(count - queues.length, 0) }, (_, index) => {
    const state = states[index % states.length] ?? 'running'
    const running = state === 'running'
    return {
      name: `${kinds[index % kinds.length]}:${tenants[index % tenants.length]}-${Math.floor(index / tenants.length) + 1}`,
      description: index % 3 === 0 ? null : `Work for tenant ${tenants[index % tenants.length]}.`,
      state,
      waiting: (index * 37) % 900,
      active: running ? (index % 8) + 1 : 0,
      delayed: index % 5 === 0 ? (index * 131) % 20_000 : 0,
      prioritized: index % 11 === 0 ? 4 : 0,
      failed: index % 4 === 0 ? (index * 53) % 3_000 : 0,
      completed: 1_000 + ((index * 104_729) % 9_000_000),
      workers: state === 'no-workers' ? 0 : (index % 4) + 1,
      concurrency: ((index % 4) + 1) * 8,
      throughputPerMinute: running ? (index * 17) % 1_200 : 0,
      p95DurationMs: index % 9 === 0 ? null : 120 + ((index * 977) % 60_000),
      oldestWaitingAt: (index * 37) % 900 === 0 ? null : minutesAgo((index % 120) + 0.5),
      lastFailureAt: index % 4 === 0 ? minutesAgo((index * 13) % 4_000) : null,
    }
  })

  return [...queues, ...generated]
}

/* Jobs */

export type JobState =
  | 'waiting'
  | 'waiting-children'
  | 'prioritized'
  | 'delayed'
  | 'active'
  | 'completed'
  | 'failed'
  | 'paused'
  | 'stalled'

export type Job = {
  id: string
  name: string
  queue: string
  state: JobState
  attemptsMade: number
  attempts: number
  priority: number | null
  progress: number | null
  createdAt: string
  processedAt: string | null
  finishedAt: string | null
  delayUntil: string | null
  durationMs: number | null
  failedReason: string | null
  parentId: string | null
  worker: string | null
}

export const jobs: Job[] = [
  {
    id: '38119871',
    name: 'deliver-event',
    queue: 'webhooks.stripe.deliver',
    state: 'failed',
    attemptsMade: 5,
    attempts: 5,
    priority: null,
    progress: null,
    createdAt: minutesAgo(1_462),
    processedAt: minutesAgo(1),
    finishedAt: minutesAgo(0.8),
    delayUntil: null,
    durationMs: 10_004,
    failedReason:
      'POST https://hooks.northwind-traders.example.com/stripe/v2/events failed: connect ETIMEDOUT 203.0.113.42:443 after 10000ms (attempt 5 of 5). The endpoint has not answered since 2026-09-27T14:10Z. The event evt_1Q8xYzLkdIwHu7ix0aB3cD9e is kept for 30 days.',
    parentId: null,
    worker: 'worker-webhooks-7c9f4-2',
  },
  {
    id: '38119870',
    name: 'deliver-event',
    queue: 'webhooks.stripe.deliver',
    state: 'delayed',
    attemptsMade: 2,
    attempts: 5,
    priority: null,
    progress: null,
    createdAt: minutesAgo(12),
    processedAt: minutesAgo(4),
    finishedAt: null,
    delayUntil: minutesFromNow(16),
    durationMs: null,
    failedReason: 'Endpoint answered 503 Service Unavailable.',
    parentId: null,
    worker: null,
  },
  {
    id: '38119869',
    name: 'deliver-event',
    queue: 'webhooks.stripe.deliver',
    state: 'active',
    attemptsMade: 0,
    attempts: 5,
    priority: null,
    progress: null,
    createdAt: minutesAgo(0.3),
    processedAt: minutesAgo(0.1),
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: 'worker-webhooks-7c9f4-11',
  },
  {
    id: '38119868',
    name: 'deliver-event',
    queue: 'webhooks.stripe.deliver',
    state: 'completed',
    attemptsMade: 1,
    attempts: 5,
    priority: null,
    progress: null,
    createdAt: minutesAgo(0.5),
    processedAt: minutesAgo(0.4),
    finishedAt: minutesAgo(0.4),
    delayUntil: null,
    durationMs: 212,
    failedReason: null,
    parentId: null,
    worker: 'worker-webhooks-7c9f4-3',
  },
  {
    id: '20442',
    name: 'sync-catalog',
    queue: 'imports:shopify-catalog-sync-for-large-merchants-over-50k-skus',
    state: 'waiting-children',
    attemptsMade: 0,
    attempts: 1,
    priority: 1,
    progress: 41,
    createdAt: minutesAgo(214),
    processedAt: minutesAgo(213),
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: null,
  },
  {
    id: '20443',
    name: 'sync-catalog-page',
    queue: 'imports:shopify-catalog-sync-for-large-merchants-over-50k-skus',
    state: 'prioritized',
    attemptsMade: 0,
    attempts: 3,
    priority: 1,
    progress: null,
    createdAt: minutesAgo(213),
    processedAt: null,
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: '20442',
    worker: null,
  },
  {
    id: '20391',
    name: 'sync-catalog-page',
    queue: 'imports:shopify-catalog-sync-for-large-merchants-over-50k-skus',
    state: 'failed',
    attemptsMade: 3,
    attempts: 3,
    priority: 1,
    progress: 88,
    createdAt: minutesAgo(900),
    processedAt: minutesAgo(214),
    finishedAt: minutesAgo(214),
    delayUntil: null,
    durationMs: 1_798_220,
    failedReason: 'Job stalled more than allowable limit',
    parentId: '20380',
    worker: 'worker-imports-58d1b-0',
  },
  {
    id: '88233',
    name: 'transcode',
    queue: 'media:transcode-4k',
    state: 'active',
    attemptsMade: 0,
    attempts: 2,
    priority: 5,
    progress: 63,
    createdAt: minutesAgo(18),
    processedAt: minutesAgo(9),
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: 'gpu-worker-a10g-1',
  },
  {
    id: '88229',
    name: 'transcode',
    queue: 'media:transcode-4k',
    state: 'stalled',
    attemptsMade: 1,
    attempts: 2,
    priority: 5,
    progress: 12,
    createdAt: minutesAgo(52),
    processedAt: minutesAgo(40),
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: 'gpu-worker-a10g-0',
  },
  {
    id: '402119',
    name: 'generate-invoice',
    queue: 'billing:invoice-generate',
    state: 'paused',
    attemptsMade: 0,
    attempts: 3,
    priority: null,
    progress: null,
    createdAt: minutesAgo(190),
    processedAt: null,
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: null,
  },
  {
    id: '9340',
    name: 'export-orders',
    queue: 'reports.export-csv',
    state: 'waiting',
    attemptsMade: 0,
    attempts: 1,
    priority: null,
    progress: null,
    createdAt: minutesAgo(71),
    processedAt: null,
    finishedAt: null,
    delayUntil: null,
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: null,
  },
  {
    id: '1403',
    name: 'purge-completed-jobs',
    queue: 'cleanup',
    state: 'delayed',
    attemptsMade: 0,
    attempts: 1,
    priority: null,
    progress: null,
    createdAt: minutesAgo(1_440),
    processedAt: null,
    finishedAt: null,
    delayUntil: minutesFromNow(208),
    durationMs: null,
    failedReason: null,
    parentId: null,
    worker: null,
  },
]

/**
 * A long list of jobs for the extreme state of a table: 500 webhook jobs in
 * all states, made from a fixed sequence, so every run gives the same rows.
 * `options` makes the jobs of another queue: its name, its job names in
 * turn, and its failed reasons in turn.
 */
export function manyJobs(
  count = 500,
  options: { queue?: string; names?: string[]; failedReasons?: string[] } = {}
): Job[] {
  const states: JobState[] = [
    'completed',
    'completed',
    'completed',
    'failed',
    'delayed',
    'active',
    'waiting',
  ]
  const endpoints = [
    'hooks.northwind-traders.example.com',
    'api.harbor-and-pine.example.com',
    'kestrel-labs.example.net',
    'webhooks.bluefin-logistics-international-freight.example.com',
  ]

  return Array.from({ length: count }, (_, index) => {
    const state = states[index % states.length] ?? 'completed'
    const finished = state === 'completed' || state === 'failed'
    return {
      id: String(38119867 - index),
      name: options.names?.[index % options.names.length] ?? 'deliver-event',
      queue: options.queue ?? 'webhooks.stripe.deliver',
      state,
      attemptsMade: state === 'failed' ? 5 : (index % 3) + (finished ? 1 : 0),
      attempts: 5,
      priority: null,
      progress: state === 'active' ? (index * 37) % 100 : null,
      createdAt: minutesAgo(index * 1.5 + 1),
      processedAt: state === 'waiting' ? null : minutesAgo(index * 1.5 + 0.5),
      finishedAt: finished ? minutesAgo(index * 1.5) : null,
      delayUntil: state === 'delayed' ? minutesFromNow(((index * 7) % 60) + 1) : null,
      durationMs: finished ? 180 + ((index * 977) % 9_800) : null,
      failedReason:
        state !== 'failed'
          ? null
          : (options.failedReasons?.[index % options.failedReasons.length] ??
            `POST https://${endpoints[index % endpoints.length]}/events failed: 502 Bad Gateway`),
      parentId: null,
      worker: state === 'active' ? `worker-webhooks-7c9f4-${index % 16}` : null,
    }
  })
}

/* One job, for the job screen */

const failedStack = [
  'Error: connect ETIMEDOUT 203.0.113.42:443',
  '    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1607:16)',
  '    at TCPConnectWrap.callbackTrampoline (node:internal/async_hooks:130:17)',
  '    at Socket.emit (node:events:519:28)',
  '    at emitErrorNT (node:internal/streams/destroy:169:8)',
  '    at emitErrorCloseNT (node:internal/streams/destroy:128:3)',
  '    at process.processTicksAndRejections (node:internal/process/task_queues:82:21)',
  '    at async Agent.dispatch (/app/node_modules/undici/lib/dispatcher/agent.js:118:14)',
  '    at async fetchWithTimeout (/app/dist/webhooks/http.js:41:22)',
  '    at async deliver (/app/dist/webhooks/deliver.js:88:20)',
  '    at async signAndSend (/app/dist/webhooks/deliver.js:132:12)',
  '    at async Worker.processor (/app/dist/workers/webhooks.js:27:5)',
  '    at async Worker.callProcessJob (/app/node_modules/bullmq/dist/cjs/classes/worker.js:563:20)',
  '    at async Worker.processJob (/app/node_modules/bullmq/dist/cjs/classes/worker.js:602:28)',
  '    at async Worker.retryIfFailed (/app/node_modules/bullmq/dist/cjs/classes/worker.js:790:24)',
  '    at async Worker.mainLoop (/app/node_modules/bullmq/dist/cjs/classes/worker.js:370:34)',
  'Caused by: AbortError: This operation was aborted',
  '    at new DOMException (node:internal/per_context/domexception:53:5)',
  '    at AbortController.abort (node:internal/abort_controller:392:18)',
  '    at Timeout._onTimeout (/app/dist/webhooks/http.js:19:16)',
  '    at listOnTimeout (node:internal/timers:581:17)',
  '    at process.processTimers (node:internal/timers:519:7)',
  '    at Object.onError (/app/node_modules/undici/lib/api/api-request.js:104:11)',
  '    at Request.onError (/app/node_modules/undici/lib/core/request.js:299:27)',
  '    at errorRequest (/app/node_modules/undici/lib/dispatcher/client.js:219:13)',
  '    at TLSSocket.<anonymous> (/app/node_modules/undici/lib/dispatcher/client-h1.js:1082:5)',
  '    at TLSSocket.emit (node:events:531:35)',
  '    at TLSSocket.emit (node:domain:488:12)',
  '    at emitErrorNT (node:internal/streams/destroy:169:8)',
  '    at emitErrorCloseNT (node:internal/streams/destroy:128:3)',
  '    at process.processTicksAndRejections (node:internal/process/task_queues:82:21)',
  '    at runNextTicks (node:internal/process/task_queues:64:3)',
  '    at listOnTimeout (node:internal/timers:545:9)',
  '    at process.processTimers (node:internal/timers:519:7)',
  '    at async Promise.all (index 0)',
  '    at async deliverBatch (/app/dist/webhooks/batch.js:55:3)',
  '    at async Worker.processor (/app/dist/workers/webhooks.js:31:7)',
  '    at async Job.moveToFailed (/app/node_modules/bullmq/dist/cjs/classes/job.js:497:21)',
  '    at async handleFailed (/app/node_modules/bullmq/dist/cjs/classes/worker.js:651:17)',
  '    at async Worker.processJob (/app/node_modules/bullmq/dist/cjs/classes/worker.js:625:13)',
].join('\n')

export type JobEvent = {
  at: string
  kind: 'created' | 'started' | 'progress' | 'log' | 'retry-scheduled' | 'failed' | 'completed'
  message: string
  attempt: number | null
}

export const failedJob = {
  id: '38119871',
  name: 'deliver-event',
  queue: 'webhooks.stripe.deliver',
  state: 'failed' as JobState,
  attemptsMade: 5,
  attempts: 5,
  createdAt: minutesAgo(1_462),
  processedAt: minutesAgo(1),
  finishedAt: minutesAgo(0.8),
  durationMs: 10_004,
  worker: 'worker-webhooks-7c9f4-2',
  failedReason:
    'POST https://hooks.northwind-traders.example.com/stripe/v2/events failed: connect ETIMEDOUT 203.0.113.42:443 after 10000ms (attempt 5 of 5). The endpoint has not answered since 2026-09-27T14:10Z. The event evt_1Q8xYzLkdIwHu7ix0aB3cD9e is kept for 30 days.',
  data: {
    endpointId: 'we_1PqRsTLkdIwHu7ixAbCdEfGh',
    url: 'https://hooks.northwind-traders.example.com/stripe/v2/events',
    event: {
      id: 'evt_1Q8xYzLkdIwHu7ix0aB3cD9e',
      type: 'invoice.payment_failed',
      apiVersion: '2026-08-27.acacia',
      account: 'acct_1OaBcDLkdIwHu7ix',
      livemode: true,
      created: 1790520600,
    },
    signatureVersion: 'v1',
    tenant: { id: 'tn_4821', slug: 'northwind-traders', region: 'eu-west-1' },
  },
  opts: {
    attempts: 5,
    backoff: { type: 'exponential', delay: 30_000 },
    removeOnComplete: { age: 86_400, count: 10_000 },
    removeOnFail: { age: 2_592_000 },
    timeout: 10_000,
  },
  returnValue: null,
  stacktrace: failedStack,
  logs: [
    'Signing payload with whsec_…9f2a',
    'Resolved hooks.northwind-traders.example.com to 203.0.113.42',
    'POST started with timeout 10000ms',
    'No answer after 10000ms, request aborted',
  ],
}

/* Errors, as the server sends them: a raw stack string and nested errors */

export type JobError = {
  name: string
  message: string
  stack?: string
  cause?: JobError
  errors?: JobError[]
}

function stackOf(head: string, frames: string[]): string {
  return [head, ...frames.map((frame) => `    at ${frame}`)].join('\n')
}

/** One error with no cause: a job that failed in the app's own code. */
export const signatureError: JobError = {
  name: 'WebhookSignatureError',
  message:
    'The signing secret for endpoint we_1PqRsTLkdIwHu7ixAbCdEfGh was rotated on 2026-09-27. Sign with the new secret, or keep the old one active for 24 hours.',
  stack: stackOf(
    'WebhookSignatureError: The signing secret for endpoint we_1PqRsTLkdIwHu7ixAbCdEfGh was rotated on 2026-09-27.',
    [
      'signPayload (/app/dist/webhooks/sign.js:22:11)',
      'signAndSend (/app/dist/webhooks/deliver.js:128:18)',
      'deliver (/app/dist/webhooks/deliver.js:88:20)',
      'async Worker.processor (/app/dist/workers/webhooks.js:27:5)',
      'async Worker.callProcessJob (/app/node_modules/bullmq/dist/cjs/classes/worker.js:563:20)',
    ]
  ),
}

/** The error of `failedJob`: a timeout, caused by an abort, caused by a reset socket. */
export const timeoutError: JobError = {
  name: 'Error',
  message: failedJob.failedReason,
  stack: failedStack.split('\nCaused by:')[0] ?? failedStack,
  cause: {
    name: 'AbortError',
    message: 'This operation was aborted',
    stack: stackOf('AbortError: This operation was aborted', [
      'new DOMException (node:internal/per_context/domexception:53:5)',
      'AbortController.abort (node:internal/abort_controller:392:18)',
      'Timeout._onTimeout (/app/dist/webhooks/http.js:19:16)',
      'listOnTimeout (node:internal/timers:581:17)',
      'process.processTimers (node:internal/timers:519:7)',
    ]),
    cause: {
      name: 'Error',
      message: 'socket hang up (ECONNRESET)',
      stack: stackOf('Error: socket hang up', [
        'TLSSocket.socketOnEnd (node:_http_client:524:23)',
        'TLSSocket.emit (node:events:531:35)',
        'endReadableNT (node:internal/streams/readable:1698:12)',
      ]),
    },
  },
}

/** A chain longer than the view shows: seven causes, from a retry wrapper. */
function retryChain(tries: number): JobError {
  if (tries === 0) {
    return { name: 'Error', message: 'connect ECONNREFUSED 198.51.100.7:443' }
  }
  return {
    name: 'Error',
    message: `Try ${tries} failed: 503 Service Unavailable from api.harbor-and-pine.example.com`,
    cause: retryChain(tries - 1),
  }
}

export const longChainError: JobError = {
  name: 'RetryError',
  message: 'Gave up after 7 tries in 4 minutes',
  cause: retryChain(7),
}

/**
 * A fan-out job that sends one event to 40 endpoints and throws an
 * `AggregateError` for the 13 that failed. Child 3 is a group of its own,
 * and the cause of child 3.2 is child 1 again.
 */
const endpointTimeout: JobError = {
  name: 'Error',
  message: 'POST hooks.northwind-traders.example.com failed: connect ETIMEDOUT',
  stack: stackOf('Error: POST hooks.northwind-traders.example.com failed: connect ETIMEDOUT', [
    'TCPConnectWrap.afterConnect [as oncomplete] (node:net:1607:16)',
    'async fetchWithTimeout (/app/dist/webhooks/http.js:41:22)',
    'async deliverOne (/app/dist/webhooks/fan_out.js:34:9)',
  ]),
  cause: { name: 'AbortError', message: 'This operation was aborted' },
}

const otherEndpoints = [
  'meridian-health-partners.example.org',
  'copperleaf.example.com',
  'oakline-studio.example.com',
  'api.bluefin-logistics-international-freight.example.com',
  'hooks.tidewater.example.io',
  'events.larkspur-dental.example.com',
  'webhooks.granite-and-oak.example.com',
  'in.parcelpoint.example.net',
  'api.sundial-bakery.example.com',
]

export const fanOutError: JobError = {
  name: 'AggregateError',
  message: '13 of 40 endpoints failed for evt_1Q8xYzLkdIwHu7ix0aB3cD9e',
  stack: stackOf('AggregateError: 13 of 40 endpoints failed for evt_1Q8xYzLkdIwHu7ix0aB3cD9e', [
    'fanOut (/app/dist/webhooks/fan_out.js:61:11)',
    'async Worker.processor (/app/dist/workers/webhooks.js:31:7)',
    'async Worker.callProcessJob (/app/node_modules/bullmq/dist/cjs/classes/worker.js:563:20)',
  ]),
  errors: [
    endpointTimeout,
    { name: 'HttpError', message: '502 Bad Gateway from api.harbor-and-pine.example.com/events' },
    {
      name: 'AggregateError',
      message: '2 of 3 regional endpoints failed for kestrel-labs.example.net',
      errors: [
        { name: 'Error', message: 'getaddrinfo ENOTFOUND eu.kestrel-labs.example.net' },
        { name: 'HttpError', message: '429 Too Many Requests', cause: endpointTimeout },
      ],
    },
    signatureError,
    ...otherEndpoints.map((host, index) => ({
      name: 'HttpError',
      message: `${500 + (index % 4)} from ${host}/events`,
    })),
  ],
}

/**
 * The events of a job. The usual job has a few events. The extreme job has
 * 200: a long import that logs each page it reads.
 */
export const failedJobEvents: JobEvent[] = [
  {
    at: minutesAgo(1_462),
    kind: 'created',
    message: 'Added by stripe-event-router',
    attempt: null,
  },
  {
    at: minutesAgo(1_462),
    kind: 'started',
    message: 'Picked by worker-webhooks-7c9f4-9',
    attempt: 1,
  },
  {
    at: minutesAgo(1_461.8),
    kind: 'retry-scheduled',
    message: 'ETIMEDOUT; next attempt in 30s',
    attempt: 1,
  },
  {
    at: minutesAgo(1_461.3),
    kind: 'started',
    message: 'Picked by worker-webhooks-7c9f4-4',
    attempt: 2,
  },
  {
    at: minutesAgo(1_461.1),
    kind: 'retry-scheduled',
    message: '503 Service Unavailable; next attempt in 60s',
    attempt: 2,
  },
  {
    at: minutesAgo(1_460),
    kind: 'started',
    message: 'Picked by worker-webhooks-7c9f4-2',
    attempt: 3,
  },
  {
    at: minutesAgo(1_459.8),
    kind: 'retry-scheduled',
    message: 'ETIMEDOUT; next attempt in 120s',
    attempt: 3,
  },
  {
    at: minutesAgo(1_457.6),
    kind: 'started',
    message: 'Picked by worker-webhooks-7c9f4-14',
    attempt: 4,
  },
  {
    at: minutesAgo(1_457.4),
    kind: 'retry-scheduled',
    message: 'ETIMEDOUT; next attempt in 24h (endpoint backoff)',
    attempt: 4,
  },
  { at: minutesAgo(1), kind: 'started', message: 'Picked by worker-webhooks-7c9f4-2', attempt: 5 },
  { at: minutesAgo(0.8), kind: 'failed', message: 'ETIMEDOUT; no attempts left', attempt: 5 },
]

export function manyJobEvents(count = 200): JobEvent[] {
  return Array.from({ length: count }, (_, index) => {
    if (index === 0) {
      return {
        at: minutesAgo(214),
        kind: 'created',
        message: 'Added by catalog-sync-scheduler',
        attempt: null,
      }
    }
    if (index === count - 1) {
      return {
        at: minutesAgo(0.5),
        kind: 'progress',
        message: 'Progress 41% (20,500 of 50,112 products)',
        attempt: 1,
      }
    }
    return {
      at: minutesAgo(214 - index),
      kind: 'log',
      message: `Read page ${index} of 502 (100 products, cursor eyJsYXN0X2lkIjo${index * 7919}fQ)`,
      attempt: 1,
    }
  })
}

/* Job schedulers */

export type JobScheduler = {
  key: string
  queue: string
  jobName: string
  pattern: string | null
  everyMs: number | null
  timezone: string | null
  nextRunAt: string
  lastRunAt: string | null
  limit: number | null
  runs: number
  data: Record<string, unknown>
}

export const jobSchedulers: JobScheduler[] = [
  {
    key: 'purge-completed-jobs',
    queue: 'cleanup',
    jobName: 'purge-completed-jobs',
    pattern: '0 18 * * *',
    everyMs: null,
    timezone: 'UTC',
    nextRunAt: minutesFromNow(208),
    lastRunAt: minutesAgo(1_232),
    limit: null,
    runs: 1_402,
    data: { olderThanDays: 7, batchSize: 5_000 },
  },
  {
    key: 'nightly-catalog-sync:northwind-traders',
    queue: 'imports:shopify-catalog-sync-for-large-merchants-over-50k-skus',
    jobName: 'sync-catalog',
    pattern: '30 2 * * *',
    everyMs: null,
    timezone: 'America/Los_Angeles',
    nextRunAt: minutesFromNow(1_018),
    lastRunAt: minutesAgo(422),
    limit: null,
    runs: 311,
    data: { shop: 'northwind-traders.myshopify.com', fullSync: false },
  },
  {
    key: 'invoice-cycle',
    queue: 'billing:invoice-generate',
    jobName: 'start-invoice-cycle',
    pattern: '0 0 1 * *',
    everyMs: null,
    timezone: 'Europe/Amsterdam',
    nextRunAt: minutesFromNow(3_808),
    lastRunAt: minutesAgo(39_392),
    limit: null,
    runs: 26,
    data: {},
  },
  {
    key: 'reindex-heartbeat',
    queue: 'search-index:reindex-products',
    jobName: 'heartbeat',
    pattern: null,
    everyMs: 60_000,
    timezone: null,
    nextRunAt: minutesFromNow(0.6),
    lastRunAt: minutesAgo(0.4),
    limit: null,
    runs: 612_880,
    data: {},
  },
  {
    key: 'trial-reminder-campaign-2026-q4',
    queue: 'emails:transactional',
    jobName: 'send-trial-reminder',
    pattern: '0 9 * * 1-5',
    everyMs: null,
    timezone: 'Asia/Kolkata',
    nextRunAt: minutesFromNow(1_048),
    lastRunAt: null,
    limit: 40,
    runs: 0,
    data: { template: 'trial-ending-3-days', segment: 'trial_ends_within_3_days' },
  },
]

/* Queue settings */

export const queueSettings = {
  queue: 'webhooks.stripe.deliver',
  concurrency: 64,
  attempts: 5,
  backoff: { type: 'exponential' as const, delayMs: 30_000 },
  timeoutMs: 10_000,
  rateLimit: { max: 4_000, durationMs: 60_000 },
  stalledIntervalMs: 30_000,
  maxStalledCount: 1,
  removeOnComplete: { ageSeconds: 86_400, count: 10_000 },
  removeOnFail: { ageSeconds: 2_592_000, count: null },
  alertOnFailureRate: 0.05,
  alertChannel: '#ops-webhooks',
}

/* Overview */

/** Jobs completed and failed in each hour of the last 24 hours, oldest first. */
export const throughputByHour = Array.from({ length: 24 }, (_, index) => {
  const hour = new Date(Date.parse(NOW) - (23 - index) * 3_600_000)
  const daytime = Math.sin(((index + 4) / 24) * Math.PI * 2) * 0.45 + 1
  const completed = Math.round(248_000 * daytime + ((index * 7_919) % 18_000))
  const failed = index === 19 || index === 20 ? 9_400 + index * 11 : Math.round(completed * 0.004)
  return { hour: hour.toISOString(), completed, failed }
})

export const overviewTotals = {
  completed24h: throughputByHour.reduce((sum, point) => sum + point.completed, 0),
  failed24h: throughputByHour.reduce((sum, point) => sum + point.failed, 0),
  waitingNow: queues.reduce((sum, queue) => sum + queue.waiting, 0),
  workersOnline: queues.reduce((sum, queue) => sum + queue.workers, 0),
  workersPrior: 36,
  completedPrior24h: 5_902_118,
  failedPrior24h: 14_880,
}
