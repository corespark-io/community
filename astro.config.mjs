// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import icon from "astro-icon";
import { AstroPWAIntegration as AstroPWA } from '@vite-pwa/astro';
import { pwaConfig } from './src/pwa-config.ts';

// https://astro.build/config
export default defineConfig({
  site: 'https://community.corespark.io',
  integrations: [mdx(), sitemap(), icon(), AstroPWA({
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
      runtimeCaching: [
        {
          urlPattern: /^https:\/\/[a-z]\.basemaps\.cartocdn\.com\/.*/, // Cache map tiles from CartoDB
          handler: 'StaleWhileRevalidate',
          options: {
            cacheName: 'map-tiles',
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