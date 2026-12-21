// https://nuxt.com/docs/api/configuration/nuxt-config
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://slides.developingdvlpr.com'

// Dialects' theme script, inlined before first paint. It sets .light/.dark,
// data-theme and data-surface on <html> from the saved choice or the OS.
const themeInit = readFileSync(createRequire(import.meta.url).resolve('@nerajno/dialects/theme-init.js'), 'utf8')

// Dialects' self-hosted mono face, as woff (Satori can't read woff2).
const mono = createRequire(import.meta.url).resolve('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff')

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',

  runtimeConfig: {
    public: {
      siteUrl,
    },
  },

  // Netlify serves this site as static files, so every route a visitor can
  // land on directly must be prerendered. Anything else falls through the
  // netlify.toml catch-all to the homepage and hydrates as `/`.
  routeRules: {
    '/': { prerender: true },
    '/about': { prerender: true },
    '/legacy': { prerender: true },
    '/decks/**': { prerender: true },
    '/topics/**': { prerender: true },
  },

  devtools: { enabled: process.env.NODE_ENV !== 'production' },

  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxt/content',
    '@pinia/nuxt',
    '@nuxtjs/sitemap',
    '@nuxt/eslint',
    'nuxt-og-image',
  ],

  // The OG card (components/OgImage/DeckCard.vue) renders with Satori, which
  // can't read the site's woff2 variable fonts. Static cuts of the same Dialects
  // faces: body first (Satori's default face), display for titles, mono local.
  ogImage: {
    fonts: [
      'Plus+Jakarta+Sans:400',
      'Plus+Jakarta+Sans:600',
      'Fraunces:600',
      { name: 'JetBrains Mono', weight: 400, path: mono, absolutePath: true },
    ],
  },

  site: {
    url: 'https://slides.developingdvlpr.com',
    name: 'Slide Warehouse',
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  nitro: {
    prerender: {
      // The homepage links every deck, so new decks are picked up without
      // editing a list. The routes below stay as a floor for tag pages.
      crawlLinks: true,
      routes: [
        '/about',
        '/topics',
        '/topics/vue',
        '/topics/nuxt',
        '/topics/javascript',
        '/topics/typescript',
        '/topics/career',
        '/topics/soft-skills',
        '/topics/fundamentals',
        '/topics/architecture',
        '/topics/accessibility',
        '/topics/community',
      ],
    },
  },

  css: ['~/assets/css/main.css'],


  app: {
    head: {
      // teach surface (Dialects): server-rendered too, so the first paint is right
      // before theme-init.js runs.
      htmlAttrs: { lang: 'en', 'data-surface': 'teach' },
      title: 'Slide Warehouse',
      meta: [
        { name: 'description', content: 'Browse, search, and share Reveal.js presentations by @Nerajno' },
        { name: 'theme-color', content: '#090f0c' },
        { property: 'og:site_name', content: 'Slide Warehouse' },
        { property: 'og:image', content: `${siteUrl}/og-default.png` },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: `${siteUrl}/og-default.png` },
      ],
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
        { rel: 'manifest', href: '/site.webmanifest' },
      ],
      script: [
        {
          // `innerHTML`, not `children` — the latter is not part of the head
          // script schema and was the source of a long-standing TS2353.
          innerHTML: themeInit,
          'data-surface': 'teach',
        },
      ],
    },
  },
})
