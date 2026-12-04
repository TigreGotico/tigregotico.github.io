import { getCollection } from 'astro:content';
import type { GetStaticPaths } from 'astro';
import { blogSlug, type Locale } from '../i18n';

/** Published posts of one locale, newest first. Future-dated posts wait for a rebuild after their date. */
export async function publishedPosts(locale: Locale) {
  const posts = await getCollection('blog', ({ data }) => data.lang === locale && !data.draft && data.date.valueOf() <= Date.now());
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** getStaticPaths for the post routes of one locale. */
export const blogStaticPaths = (locale: Locale): GetStaticPaths => async () => {
  const posts = await publishedPosts(locale);
  return posts.map((post, i) => ({
    params: { slug: blogSlug(post.id) },
    props: { post, prev: posts[i - 1] ?? null, next: posts[i + 1] ?? null },
  }));
};
