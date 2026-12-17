/** Look for a final `throw` in the last statement of a block or both branches of an `if`. */
function endsWithThrow(node) {
  if (!node) {
    return false
  }
  switch (node.type) {
    case 'ThrowStatement':
      return true
    case 'BlockStatement':
      return endsWithThrow(node.body.at(-1))
    case 'IfStatement':
      return endsWithThrow(node.consequent) && endsWithThrow(node.alternate)
    default:
      return false
  }
}

/** Report a catch block unless its final statement throws on every branch. */
export default {
  meta: {
    type: 'problem',
    messages: {
      rethrow: 'Handle the errors you expect and rethrow all others.',
    },
  },
  create(context) {
    return {
      CatchClause(node) {
        if (!endsWithThrow(node.body)) {
          context.report({ node, messageId: 'rethrow' })
        }
      },
    }
  },
}
