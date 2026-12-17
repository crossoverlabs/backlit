/*
 * Checks that the docs site works under `usebacklit.com/docs`.
 *
 * A Cloudflare Worker on the route `usebacklit.com/docs*` serves the folder
 * `apps/docs/site`. The website on AdonisJS serves each other path. So each
 * page, link and asset of the docs must start with `/docs/`, and the build
 * must be in `site/docs/`, with `_headers` at the root of `site/`.
 *
 * Run `pnpm turbo run package --filter=@usebacklit/docs` first.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SITE = join(ROOT, 'apps/docs/site')
const BASE = '/docs'
const SITEMAP_URL = 'https://usebacklit.com/docs/'

/**
 * A root-relative `href` or `src` attribute, such as `href="/docs/pipeline"`.
 * A protocol-relative URL, such as `//example.com`, is not root-relative.
 */
const ROOT_RELATIVE = /\s(href|src)=["'](\/(?!\/)[^"']*)["']/g

const failures = []

function fail(message) {
  failures.push(message)
  console.error(`✕ ${message}`)
}

function pass(message) {
  console.log(`✓ ${message}`)
}

function htmlFiles(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => join(entry.parentPath, entry.name))
}

for (const file of ['docs/index.html', '_headers']) {
  if (existsSync(join(SITE, file))) {
    pass(`site/${file} exists`)
  } else {
    fail(`site/${file} is missing`)
  }
}

if (existsSync(join(SITE, 'docs'))) {
  const files = htmlFiles(join(SITE, 'docs'))
  let links = 0
  let outside = 0
  for (const file of files) {
    const html = readFileSync(file, 'utf8')
    for (const match of html.matchAll(ROOT_RELATIVE)) {
      links++
      const url = match[2]
      if (url !== BASE && !url.startsWith(`${BASE}/`) && !url.startsWith(`${BASE}?`)) {
        outside++
        fail(`${relative(SITE, file)}: ${match[1]}="${url}" does not start with ${BASE}/`)
      }
    }
  }
  if (files.length === 0) {
    fail('site/docs has no HTML file')
  } else if (links === 0) {
    fail('the HTML files have no root-relative href or src')
  } else if (outside === 0) {
    pass(`${links} root-relative links in ${files.length} HTML files`)
  }
}

const sitemap = join(SITE, 'docs/sitemap.xml')
if (!existsSync(sitemap)) {
  fail('site/docs/sitemap.xml is missing')
} else if (readFileSync(sitemap, 'utf8').includes(`<loc>${SITEMAP_URL}`)) {
  pass(`Found a sitemap URL starting with ${SITEMAP_URL}`)
} else {
  fail(`No sitemap URL starts with ${SITEMAP_URL}`)
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
