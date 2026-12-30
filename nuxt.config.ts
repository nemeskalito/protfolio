export default defineNuxtConfig({
  compatibilityDate: '2026-03-01',
  devtools: { enabled: false },
  telemetry: false,
  ssr: true,
  typescript: { strict: true },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Igor Borisenko — Frontend Developer',
      meta: [
        { name: 'theme-color', content: '#090c21' },
        { name: 'description', content: 'Igor Borisenko, frontend developer working with Vue, Nuxt and TypeScript. Explore my work on ZarGates and my experiments with AI video.' },
      ],
      link: [
        { rel: 'icon', href: '/media/igor.jpg', type: 'image/jpeg' },
        { rel: 'preload', as: 'font', href: '/media/Manrope.ttf', type: 'font/ttf', crossorigin: 'anonymous' },
        { rel: 'preload', as: 'image', href: '/media/shore.webp' },
      ],
    },
  },
  nitro: { prerender: { routes: ['/'] } },
})
