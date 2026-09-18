import { createElement, type ComponentType } from 'react'
import { render } from 'react-email'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'

import {
  CONFIRMATION_PLACEHOLDERS,
  NEWSLETTER_PLACEHOLDERS,
} from '../src/shared/emails/placeholders.ts'

const OUTPUT = new URL('../src/shared/emails/generated/shells.ts', import.meta.url)

/** Writes a string as a TypeScript literal in the format that Prettier keeps. */
function literal(value: string) {
  const escaped = value
    .replaceAll('\\', '\\\\')
    .replaceAll("'", "\\'")
    .replaceAll('\r', '\\r')
    .replaceAll('\n', '\\n')
  return `'${escaped}'`
}

/**
 * Renders each email template one time, with a placeholder in each prop, and
 * returns the source text of `generated/shells.ts`. Tailwind runs here and at no
 * other time.
 *
 * Vite loads the templates, because Node cannot read a `.tsx` file.
 */
export async function buildShellsSource() {
  const vite = await createServer({
    configFile: false,
    root: new URL('..', import.meta.url).pathname,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true },
  })

  try {
    const load = async (file: string, props: Record<string, string>) => {
      const module = await vite.ssrLoadModule(`/src/shared/emails/templates/${file}`)
      return render(createElement(module.default as ComponentType<Record<string, string>>, props))
    }

    const newsletter = await load('newsletter.tsx', NEWSLETTER_PLACEHOLDERS)
    const confirmation = await load('confirmation.tsx', CONFIRMATION_PLACEHOLDERS)

    return [
      '// This file is generated. Do not edit it. Run `pnpm emails:build` after a',
      '// change to a template in `src/shared/emails/templates`.',
      '',
      '/** The newsletter email, with Tailwind inlined and a placeholder for each value. */',
      'export const NEWSLETTER_SHELL =',
      `  ${literal(newsletter)}`,
      '',
      '/** The confirmation email, with Tailwind inlined and a placeholder for each value. */',
      'export const CONFIRMATION_SHELL =',
      `  ${literal(confirmation)}`,
      '',
    ].join('\n')
  } finally {
    await vite.close()
  }
}

if (import.meta.main) {
  await mkdir(new URL('.', OUTPUT), { recursive: true })
  await writeFile(OUTPUT, await buildShellsSource())
  console.log('Wrote src/shared/emails/generated/shells.ts')
}
