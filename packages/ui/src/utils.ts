/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { ManifestExtension } from '@backlit/contract'

import type { BacklitClientExtension } from './types.ts'

/** The disagreements already reported, so each one is printed once. */
const reported = new Set<string>()

/**
 * Warns about each extension the two sides do not agree on.
 *
 * An extension is installed twice, once on each side, and nothing checks that
 * both were done: the two halves are built as separate programs, so the only
 * moment they can be compared is when the client has the server's list in front
 * of it. That moment is boot, before anything has been drawn.
 *
 * Only identity is compared, because identity is all the server can describe. It
 * knows which extensions it was handed; it holds no record of the kinds they can
 * emit, so it cannot say whether the client is able to draw them.
 *
 * Versions are compared as plain strings, and only when both sides give one.
 * Both are printed and neither is called newer, since a rule about which is
 * would be one more thing to get wrong.
 *
 * Each disagreement is printed once. This runs while a component renders, so
 * without that it would print again on every re-render.
 */
export function reportExtensionParity(
  client: BacklitClientExtension[],
  server: ManifestExtension[] | undefined
): void {
  if (!server) {
    return
  }

  const onClient = new Map(client.map((extension) => [extension.name, extension.version]))
  const onServer = new Map(server.map((extension) => [extension.name, extension.version]))

  const warnOnce = (key: string, message: string) => {
    if (reported.has(key)) {
      return
    }
    reported.add(key)
    console.warn(message)
  }

  for (const [name, serverVersion] of onServer) {
    if (!onClient.has(name)) {
      warnOnce(
        `server-only:${name}`,
        `[backlit] the server has extension "${name}" installed, this client does not. ` +
          `Whatever it contributes will render as a fallback. Add it to <BacklitApp extensions={[…]} />.`
      )
      continue
    }

    const clientVersion = onClient.get(name)
    if (
      serverVersion !== undefined &&
      clientVersion !== undefined &&
      serverVersion !== clientVersion
    ) {
      warnOnce(
        `version:${name}`,
        `[backlit] extension "${name}" differs between the two sides: the server has ` +
          `${serverVersion}, this client has ${clientVersion}.`
      )
    }
  }

  for (const name of onClient.keys()) {
    if (!onServer.has(name)) {
      warnOnce(
        `client-only:${name}`,
        `[backlit] this client has extension "${name}" installed, the server does not. ` +
          `The first view using its builders will fail. Add it to defineApp({ extensions: [...] }).`
      )
    }
  }
}
