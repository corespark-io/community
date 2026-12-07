// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import icon from "astro-icon";
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';
import { pwaConfig } from './src/pwa-config.ts';
import { tileCachePattern } from './src/utils/basemap.ts';

// https://astro.build/config
export default defineConfig({
  // Whitespace compression drops the space between text and a following inline link
  compressHTML: false,
  site: 'https://community.corespark.io',
  integrations: [mdx(), sitemap({ filter: (page) => !/\/404\/?$/.test(page) && !page.includes('/members/verify'), lastmod: new Date() }), icon(), AstroPWA({
    mode: 'production',
    base: '/',
    scope: '/',
    registerType: 'autoUpdate',
    manifest: {
      name: pwaConfig.name,
      short_name: pwaConfig.shortName,
      description: pwaConfig.description,
      theme_color: pwaConfig.themeColor,
      background_color: pwaConfig.backgroundColor,
      lang: 'en-US',
      display: 'standalone',
      icons: [
        {
          src: 'android-chrome-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any'
        },
        {
          src: 'android-chrome-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any'
        },
        {
          src: 'logo-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable'
        }
      ],
    },
    pwaAssets: {
      config: true,
    },
    generateSW: {
      cleanupOutdatedCaches: true,
      navigateFallback: null,
      navigateFallbackDenylist: [
        /^\/members\/verify/, // Never fallback for the verify page
        /\?/,                 // Never fallback for ANY url with a query param
      ],
      clientsClaim: false,
      globPatterns: ['**/*.{css,js,html,png,ico,txt,webp,json,woff,woff2}'],
      globIgnores: ['**/404.html'],
      // Astro pages are emitted as "<dir>/index.html" but the PWA plugin lists them as "<dir>".
      // Browsers request "/<dir>/", which Workbox only maps to "<dir>/index.html".
      manifestTransforms: [
        (entries) => ({
          manifest: entries.map((e) => (/^[^.]+$/.test(e.url) && e.url !== '/' ? { ...e, url: `${e.url}/index.html` } : e)),
          warnings: [],
        }),
      ],
      runtimeCaching: [
        {
          urlPattern: tileCachePattern(), // Cache OpenFreeMap tiles, styles, sprites and fonts
          handler: 'StaleWhileRevalidate',
          options: {
            cacheName: 'map-tiles',
            expiration: {
              maxEntries: 500,
              maxAgeSeconds: 60 * 60 * 24 * 30,
            },
            cacheableResponse: {
              statuses: [0, 200],
            },
          },
        },
        {
          urlPattern: ({ request }) => request.mode === 'navigate',
          handler: 'NetworkFirst',
          options: {
            cacheName: 'app-cache',
            expiration: {
              maxEntries: 50,
            },
            cacheableResponse: {
              statuses: [200],
            },
          },
        },
      ],
    },
  }),],
  base: '/',
  server: {
    allowedHosts: ['corespark.io', 'community.corespark.io', 'web-dev.corespark.io', 'community-dev.corespark.io'],
  },
});