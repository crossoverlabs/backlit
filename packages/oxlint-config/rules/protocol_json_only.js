/** The global types that JSON cannot carry. */
const NON_JSON_TYPES = new Set([
  'Date',
  'Map',
  'Set',
  'WeakMap',
  'WeakSet',
  'RegExp',
  'Promise',
  'Error',
])

/** Reports each type in `protocol` that cannot go over the wire as JSON. */
export default {
  meta: {
    type: 'problem',
    messages: {
      notJson:
        '`protocol` describes JSON. `{{name}}` cannot go over the wire. Use a JSON value, for example a string for a date.',
    },
  },
  create(context) {
    const report = (node, name) => context.report({ node, messageId: 'notJson', data: { name } })
    return {
      TSFunctionType: (node) => report(node, 'function'),
      TSConstructorType: (node) => report(node, 'constructor'),
      TSMethodSignature: (node) => report(node, 'method'),
      TSSymbolKeyword: (node) => report(node, 'symbol'),
      TSBigIntKeyword: (node) => report(node, 'bigint'),
      TSUndefinedKeyword: (node) => report(node, 'undefined'),
      TSTypeReference(node) {
        if (node.typeName.type === 'Identifier' && NON_JSON_TYPES.has(node.typeName.name)) {
          report(node, node.typeName.name)
        }
      },
    }
  },
}
