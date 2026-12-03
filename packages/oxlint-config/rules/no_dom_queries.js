/** The DOM methods that query elements without a locator. */
const DOM_QUERIES = new Set(['querySelector', 'querySelectorAll', 'getElementById'])

/** The render results that give the raw DOM. */
const RAW_DOM = new Set(['container', 'baseElement'])

/** The name of a non-computed key. */
const keyName = (node) => (node.type === 'Identifier' ? node.name : undefined)

/** Reports a DOM query, and each read of `container` or `baseElement`. */
export default {
  meta: {
    type: 'suggestion',
    messages: {
      locator:
        "Query with a locator, such as `getByRole`. Testing Library: 'Avoid using `container` to query for elements!'",
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'locator' })
    return {
      CallExpression(node) {
        if (node.callee.type !== 'MemberExpression' || node.callee.computed) {
          return
        }
        const name = keyName(node.callee.property)
        if (name && (DOM_QUERIES.has(name) || name.startsWith('getElementsBy'))) {
          report(node)
        }
      },
      MemberExpression(node) {
        if (!node.computed && RAW_DOM.has(keyName(node.property))) {
          report(node)
        }
      },
      Property(node) {
        if (
          node.parent.type === 'ObjectPattern' &&
          !node.computed &&
          RAW_DOM.has(keyName(node.key))
        ) {
          report(node)
        }
      },
    }
  },
}
