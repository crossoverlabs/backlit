import { configPkg } from '@backlit/eslint-config/server'
import eslintPluginAstro from 'eslint-plugin-astro'

export default configPkg(
  { ignores: ['.blume/**', '.blume-verify/**'] },
  ...eslintPluginAstro.configs['flat/recommended'],
  {
    languageOptions: {
      parserOptions: { tsconfigRootDir: import.meta.dirname },
    },
  }
)
