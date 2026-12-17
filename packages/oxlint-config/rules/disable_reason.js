/** A comment that turns off a lint rule. */
const DISABLE_COMMENT = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?:\s|$)/

/** Require whitespace before and after `--`, then a non-whitespace character. */
const REASON = /\s--\s+\S/

/** Reports a comment that turns off a lint rule and gives no reason. */
export default {
  meta: {
    type: 'suggestion',
    messages: {
      reason: 'Give the reason for this exception after ` -- `.',
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (DISABLE_COMMENT.test(comment.value) && !REASON.test(comment.value)) {
            context.report({ loc: comment.loc, messageId: 'reason' })
          }
        }
      },
    }
  },
}
