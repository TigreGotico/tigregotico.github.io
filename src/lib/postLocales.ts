import { getCollection } from 'astro:content';
import { blogSlug, type Locale } from '../i18n';

// Locales in which each blog slug is published, read once per build.
let index: Promise<Map<string, Locale[]>> | undefined;

async function build(): Promise<Map<string, Locale[]>> {
  const posts = await getCollection('blog', ({ data }) => !data.draft && data.date.valueOf() <= Date.now());
  const map = new Map<string, Locale[]>();
  for (const post of posts) {
    const slug = blogSlug(post.id);
    map.set(slug, [...(map.get(slug) ?? []), post.data.lang as Locale]);
  }
  return map;
}

export async function postLocales(slug: string): Promise<Locale[]> {
  index ??= build();
  return (await index).get(slug) ?? [];
}
