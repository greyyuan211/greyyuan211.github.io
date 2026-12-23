import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://greyyuan211.github.io',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
});
