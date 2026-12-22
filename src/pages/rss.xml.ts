import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../data/site';
import { publishedPosts } from '../lib/blogPosts';

export async function GET(context: APIContext) {
  const posts = await publishedPosts('en');

  const base = import.meta.env.BASE_URL.replace(/\/$/, '');

  return rss({
    title: site.name,
    description: site.description,
    site: context.site ?? site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `${base}/blog/${post.id}/`,
      categories: post.data.tags,
    })),
  });
}
