export type PostLang = 'en' | 'zh' | 'bilingual';

export interface PostSeriesBadge {
  id: string;
  name: string;
  part: number;
  total: number;
}

export interface PostCardItem {
  id: string;
  slug?: string | undefined;
  url: string;
  title: string;
  description: string;
  pubDate: string;
  formattedDate: string;
  tags: string[];
  category?: string | undefined;
  lang: PostLang;
  featured: boolean;
  readingTime: string;
  readingTimeMinutes?: number | undefined;
  coverImage?: string | undefined;
  series?: PostSeriesBadge | undefined;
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
