import type { TailwindConfig } from 'react-email'
import plugin from 'tailwindcss/plugin'

import { emailColors, emailFonts } from '../tokens.ts'

const fontScale = {
  12: { fontSize: '12px', fontWeight: '400', lineHeight: '18px' },
  13: { fontSize: '13px', fontWeight: '500', lineHeight: '20px' },
  32: {
    fontSize: '32px',
    fontWeight: '400',
    letterSpacing: '-0.015em',
    lineHeight: '38px',
  },
} as const

export const emailTailwindConfig: TailwindConfig = {
  plugins: [
    plugin(({ addUtilities, addVariant }) => {
      addVariant('mobile', '@media (max-width: 600px)')
      const utilities: Record<string, Record<string, string>> = {}
      for (const [step, token] of Object.entries(fontScale)) {
        utilities[`.font-${step}`] = token
      }
      addUtilities(utilities)
    }),
  ],
  theme: {
    extend: {
      colors: emailColors,
      fontFamily: {
        sans: [...emailFonts.sans],
        serif: [...emailFonts.serif],
      },
    },
  },
}
