/** Reports each type declaration of `sdk` outside `src/types/`. */
export default {
  meta: {
    type: 'problem',
    messages: {
      move: 'Move this SDK type to `src/types/<block>.ts`. Use `src/types/common.ts` if several blocks share it.',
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
