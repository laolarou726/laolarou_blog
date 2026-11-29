export type PostLang = 'en' | 'zh' | 'bilingual';

export interface PostCardItem {
  id: string;
  url: string;
  title: string;
  description: string;
  pubDate: string;
  formattedDate: string;
  tags: string[];
  category?: string;
  lang: PostLang;
  featured: boolean;
  readingTime: string;
}

export interface TagFilterItem {
  name: string;
  slug: string;
  count: number;
}

export interface TocHeading {
  depth: number;
  slug: string;
  text: string;
}
