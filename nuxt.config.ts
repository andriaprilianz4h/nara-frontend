export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  telemetry: false,
  modules: [
    '@nuxt/ui', '@pinia/nuxt',
    (_, nuxt) => {
      if (!nuxt.options.dev) return
      nuxt.hook('pages:extend', pages => {
        pages.push({
          name: 'dev-components', path: '/dev/components',
          file: nuxt.options.srcDir + '/dev/Showcase.vue'
        })
      })
    }
  ],
  ui: { fonts: false },
  css: ['@fontsource-variable/nunito/index.css', '~/assets/main.css', '~/assets/forms.css'],
  typescript: { strict: true },
  hooks: {
    // Nuxt 4.7 masih mengatur opsi lama untuk build klien dan server.
    'vite:extendConfig'(config) {
      const css = config.css
      if (css?.devSourcemap === undefined) return
      const dev = config.dev
      if (typeof dev?.sourcemap !== 'boolean') {
        const sourcemap = { css: css.devSourcemap, ...dev?.sourcemap }
        Object.assign(config, { dev: { ...dev, sourcemap } })
      }
      delete css.devSourcemap
    }
  },
  runtimeConfig: { public: { apiBase: '/api/v1', reportingActive: false } },
  nitro: {
    devProxy: {
      '/api/v1': { target: 'http://127.0.0.1:8000/api/v1', changeOrigin: false },
      '/sanctum': { target: 'http://127.0.0.1:8000/sanctum', changeOrigin: false }
    }
  },
  app: { head: { htmlAttrs: { lang: 'id', class: 'light' }, titleTemplate: '%s | NARA' } }
})

