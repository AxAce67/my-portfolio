export const ZENN_PROFILE_URL = 'https://zenn.dev/aki2957';

export type BlogPost = {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  publishedAt: string;
  // only known while Zenn's unofficial API answers
  emoji: string | null;
  likes: number | null;
};
