export type PostLang = 'en' | 'zh' | 'bilingual';

export interface SearchDocument {
  id: string;
  slug: string;
  url: string;
  title: string;
  description: string;
  pubDate: string;
  formattedDate: string;
  tags: string[];
  category?: string;
  lang: PostLang;
  readingTime: string;
  headings: string[];
  excerpt: string;
}
