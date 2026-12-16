import path from 'node:path'
import type { NextConfig } from 'next'

const config: NextConfig = {
  // The workspace has one lockfile, at the root of the repository.
  turbopack: { root: path.join(import.meta.dirname, '../..') },
}

export default config
