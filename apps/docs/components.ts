import { defineComponents } from 'blume'

import BacklitExample from './components/BacklitExample.astro'
import Carousel from './components/Carousel.astro'

export default defineComponents({
  mdx: {
    BacklitExample,
    Carousel,
  },
})
