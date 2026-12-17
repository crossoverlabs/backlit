import path from 'node:path'

/** The names of a utility file or folder. */
const UTILITY_NAMES = new Set(['utils', 'util', 'helpers', 'helper'])

/** Reports a file named, or inside a folder named, `utils`, `util`, `helpers` or `helper`. */
export default {
  meta: {
    type: 'suggestion',
    messages: {
      place:
        'Put this code in the class that needs it, or in a domain object. See the `server-code-placement` skill.',
    },
  },
  create(context) {
    return {
      Program(node) {
        const parts = context.filename.split(path.sep)
        const srcFolderIndex = parts.lastIndexOf('src')
        const folders = parts.slice(srcFolderIndex + 1, -1)
        const file = path.basename(parts.at(-1)).split('.')[0]
        if ([...folders, file].some((part) => UTILITY_NAMES.has(part))) {
          context.report({ node, messageId: 'place' })
        }
      },
    }
  },
}
