import { configPkg } from '@backlit/eslint-config/server'

/*
 * The server half only. `src/client` is ignored here and linted by its own
 * config, the same way it is typechecked by its own tsconfig — the React rules
 * have nothing to say about a builder, and the server rules have nothing to say
 * about a component.
 *
 * The root is pinned rather than inferred. An editor runs one ESLint process for
 * the whole workspace, and from there the parser can see a candidate root in
 * every package and cannot choose between them.
 */
export default configPkg(
  { ignores: ['src/client/**'] },
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  }
)
