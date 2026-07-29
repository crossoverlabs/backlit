import { configClient } from '@backlit/eslint-config/client'

/*
 * The client half only, which is what brings in the React rules and TSX. The
 * server half is linted from the package root by the server preset.
 *
 * The root is pinned rather than inferred. An editor runs one ESLint process for
 * the whole workspace, and from there the parser can see a candidate root in
 * every package and cannot choose between them.
 */
export default configClient({
  languageOptions: {
    parserOptions: { tsconfigRootDir: import.meta.dirname },
  },
})
