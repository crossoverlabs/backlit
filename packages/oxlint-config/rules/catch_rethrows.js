/** Tells whether each path through a statement ends with a `throw`. */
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

/** Reports a `catch` block that does not throw again on its last path. */
export default {
  meta: {
    type: 'problem',
    messages: {
      rethrow: 'A `catch` handles only the errors that it expects. Throw each other error again.',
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
