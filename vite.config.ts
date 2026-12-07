/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [vue()],
  test: {
    environment: 'jsdom',
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
})
