/** JavaScript types that have no JSON equivalent. */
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

/** Report types that JSON cannot represent directly. */
export default {
  meta: {
    type: 'problem',
    messages: {
      notJson:
        'JSON has no `{{name}}` type. Use a JSON value instead, such as a string for a date.',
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
