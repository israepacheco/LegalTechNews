export interface Article {
  id: string; // hash of url or title
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: string;
  category: string;
  tags: string[];
}

export interface FavoriteArticle extends Article {
  userId: string;
  articleId: string;
  savedAt: Date;
}

export type Category = 'All' | 'Artificial Intelligence' | 'Electronic Signatures' | 'Post-Quantum Cryptography';
