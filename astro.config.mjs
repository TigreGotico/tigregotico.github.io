// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

// Word count per markdown doc, exposed via remarkPluginFrontmatter.
function remarkReadingTime() {
  return function (/** @type {any} */ tree, /** @type {any} */ file) {
    let text = '';
    /** @param {any} node */
    const visit = (node) => {
      if (node.value) text += node.value + ' ';
      if (node.children) node.children.forEach(visit);
    };
    visit(tree);
    file.data.astro.frontmatter.words = text.trim().split(/\s+/).filter(Boolean).length;
  };
}

export default defineConfig({
  site: 'https://tigregotico.pt',
  base: '/',
  trailingSlash: 'ignore',
  redirects: {
    '/blog/2026-11-27-linguonnx-offline-translation-and-language-id': '/blog/2026-08-21-linguonnx-offline-translation-and-language-id',
    '/blog/2026-11-27-jevasio-and-jevhakim-small-decision-models': '/blog/2026-10-26-jevasio-and-jevhakim-small-decision-models',
    '/blog/2026-11-27-numtag-find-every-number-in-a-text': '/blog/2026-11-16-numtag-find-every-number-in-a-text',
    '/blog/2026-11-27-chronologia-dates-in-many-languages-and-calendars': '/blog/2026-11-19-chronologia-dates-in-many-languages-and-calendars',
    '/blog/2026-11-27-text2spoken-written-forms-to-spoken-words': '/blog/2026-11-22-text2spoken-written-forms-to-spoken-words',
    '/games': '/projects',
    '/pt/games': '/pt/projects',
    '/es/games': '/es/projects',
    '/de/games': '/de/projects',
    '/nl/games': '/nl/projects',
    '/fr/games': '/fr/projects',
    '/it/games': '/it/projects',
    '/ru/games': '/ru/projects',
    '/ar/games': '/ar/projects',
    '/fa/games': '/fa/projects',
    '/hi/games': '/hi/projects',
    '/zh/games': '/zh/projects',
    '/ko/games': '/ko/projects',
    '/ja/games': '/ja/projects',
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkReadingTime],
    }),
  },
  integrations: [mdx(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
