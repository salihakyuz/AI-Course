import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

// GitHub Pages: https://salihakyuz.github.io/AI-Course/
export default defineConfig({
  site: 'https://salihakyuz.github.io',
  base: '/AI-Course',
  trailingSlash: 'always',
  integrations: [react(), mdx()],
  markdown: { shikiConfig: { theme: 'github-dark-default' } },
});
