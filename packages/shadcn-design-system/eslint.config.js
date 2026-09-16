import storybook from 'eslint-plugin-storybook'
import { configClient } from '@backlit/eslint-config/client'

/*
 * The parser root is set here. In an editor, one ESLint process lints the whole
 * workspace. The parser then finds a tsconfig file in each package and cannot
 * select one. On the command line, ESLint runs from this directory, so the
 * problem does not occur there.
 */
export default configClient(
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  },
  ...storybook.configs['flat/recommended']
)
