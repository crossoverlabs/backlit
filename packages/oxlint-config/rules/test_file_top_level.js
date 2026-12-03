/** The functions that start a test or a group of tests. */
const TEST_FUNCTIONS = new Set(['test', 'describe'])

/** The identifier at the start of a call chain, such as `test` in `test.group(…)`. */
function chainRoot(node) {
  let current = node
  while (current) {
    if (current.type === 'CallExpression') {
      current = current.callee
    } else if (current.type === 'MemberExpression') {
      current = current.object
    } else {
      return current.type === 'Identifier' ? current.name : undefined
    }
  }
  return undefined
}

/** Reports each top-level statement of a test file that is not an import or a test. */
export default {
  meta: {
    type: 'suggestion',
    messages: {
      topLevel:
        'A test file has only imports and tests at its top level. Import shared setup from `tests/helpers/`, or move the setup into the body of the test.',
    },
  },
  create(context) {
    return {
      Program(program) {
        for (const node of program.body) {
          if (node.type === 'ImportDeclaration') {
            continue
          }
          if (
            node.type === 'ExpressionStatement' &&
            TEST_FUNCTIONS.has(chainRoot(node.expression))
          ) {
            continue
          }
          context.report({ node, messageId: 'topLevel' })
        }
      },
    }
  },
}
