import { defineComponents } from 'blume'

export default defineComponents({
  mdx: {
    BlockVariation: './components/BlockVariation.astro',
    FieldVariation: './components/FieldVariation.astro',
    ProtocolJson: './components/ProtocolJson.astro',
    SduiComparison: './components/SduiComparison.astro',
    ServerRequestFlow: './components/ServerRequestFlow.astro',
  },
})
