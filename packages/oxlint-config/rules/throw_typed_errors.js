/** Tells whether a thrown value is a plain `Error`, a string, a number or a template string. */
function isUntyped(argument) {
  if (!argument) {
    return false
  }
  if (argument.type === 'NewExpression' || argument.type === 'CallExpression') {
    return argument.callee.type === 'Identifier' && argument.callee.name === 'Error'
  }
  if (argument.type === 'TemplateLiteral') {
    return true
  }
  return argument.type === 'Literal' && ['string', 'number'].includes(typeof argument.value)
}

/** Reports a `throw` of a plain `Error` or of a literal. */
export default {
  meta: {
    type: 'problem',
    messages: {
      typed: 'Throw a typed error. Do not throw a string, a number or a plain `Error`.',
    },
  },
  create(context) {
    return {
      ThrowStatement(node) {
        if (isUntyped(node.argument)) {
          context.report({ node, messageId: 'typed' })
        }
      },
    }
  },
}
