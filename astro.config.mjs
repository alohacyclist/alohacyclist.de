import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://alohacyclist.de',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
