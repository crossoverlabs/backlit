/**
 * Checks the pipeline of the docs: this file runs on the server, in Node.
 * Delete it when the first real case lands.
 */
import { platform } from 'node:os'

export default () => ({ kind: 'pipeline', ranOn: `node ${process.version} on ${platform()}` })
