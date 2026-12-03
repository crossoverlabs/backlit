/** The props that give an element its style. */
const STYLE_PROPS = new Set(['className', 'style'])

/** Reports each HTML element and each style prop in `ui-core`. */
export default {
  meta: {
    type: 'problem',
    messages: {
      markup: '`ui-core` renders no HTML element and has no styles. Rendering belongs to `ui`.',
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'markup' })
    return {
      JSXOpeningElement(node) {
        const name = node.name
        if (
          name.type === 'JSXNamespacedName' ||
          (name.type === 'JSXIdentifier' && /^[a-z]/.test(name.name))
        ) {
          report(node)
        }
      },
      JSXAttribute(node) {
        if (node.name.type === 'JSXIdentifier' && STYLE_PROPS.has(node.name.name)) {
          report(node)
        }
      },
    }
  },
}
