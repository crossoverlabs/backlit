import adonisConfig from '@adonisjs/prettier-config'

export default {
  ...adonisConfig,
  printWidth: 80,
  plugins: [...adonisConfig.plugins, 'prettier-plugin-astro'],
  overrides: [
    ...(adonisConfig.overrides ?? []),
    {
      files: 'examples/**/*.ts',
      options: {
        printWidth: 60,
      },
    },
  ],
}
