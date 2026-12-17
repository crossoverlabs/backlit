/** Reports each type declaration of `sdk` outside `src/types/`. */
export default {
  meta: {
    type: 'problem',
    messages: {
      move: '`src/types/` is the one place that holds the types of `sdk`. Move this type to `src/types/<block>.ts`, or to `src/types/common.ts` when more than one block uses it.',
    },
  },
  create(context) {
    const report = (node) => context.report({ node, messageId: 'move' })
    return {
      TSInterfaceDeclaration: report,
      TSTypeAliasDeclaration: report,
    }
  },
}
