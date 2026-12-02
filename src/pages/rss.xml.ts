import rss from '@astrojs/rss';
import type { APIRoute } from 'astro';

import { getPostSlug, getPublishedPosts } from '@/lib/posts';
import { siteConfig } from '@/theme/theme.config';

export const GET: APIRoute = async (context) => {
  const posts = await getPublishedPosts({ locale: 'en' });

  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site: context.site ?? siteConfig.url,
    customData: `<language>${siteConfig.locale.toLowerCase()}</language>`,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: `/posts/${getPostSlug(post)}/`,
      categories: post.data.tags,
    })),
  });
};
