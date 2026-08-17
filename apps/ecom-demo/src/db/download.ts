import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/*
 * Downloads the Olist dataset from Kaggle into `.data/`. The dataset is
 * public, so the download needs no credentials. Run `pnpm db:download` once
 * before `pnpm db:seed`.
 */

const DATASET_URL = 'https://www.kaggle.com/api/v1/datasets/download/olistbr/brazilian-ecommerce'

const dataDir = join(dirname(fileURLToPath(import.meta.url)), '../../.data')

const marker = join(dataDir, 'olist_orders_dataset.csv')
if (existsSync(marker)) {
  console.log('Dataset already present in .data/, nothing to do.')
  process.exit(0)
}

await mkdir(dataDir, { recursive: true })

console.log('Downloading the Olist dataset (~45 MB)...')
const response = await fetch(DATASET_URL)
if (!response.ok) {
  throw new Error(`Download failed with status ${response.status}`)
}

const zipPath = join(dataDir, 'olist.zip')
await writeFile(zipPath, Buffer.from(await response.arrayBuffer()))

const unzip = spawnSync('unzip', ['-o', '-q', zipPath, '-d', dataDir], { stdio: 'inherit' })
if (unzip.status !== 0) {
  throw new Error('unzip failed')
}

console.log(`Dataset extracted to ${dataDir}`)
