import { GoogleGenAI, Type } from "@google/genai";
import { Article } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const CACHE_KEY = 'news_dashboard_cache';
const CACHE_EXPIRY = 1000 * 60 * 60; // 1 hour

interface CacheData {
  timestamp: number;
  articles: Article[];
}

export async function fetchNews(forceRefresh = false): Promise<Article[]> {
  if (!forceRefresh) {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsedCache: CacheData = JSON.parse(cached);
      if (Date.now() - parsedCache.timestamp < CACHE_EXPIRY) {
        return parsedCache.articles;
      }
    }
  }

  const prompt = `
Search for the latest news articles (from the last few days) about the following three topics:
1. Artificial Intelligence in Legal Tech and Regulation
2. Advanced and Qualified Electronic Signatures (eIDAS)
3. Post-Quantum Cryptography migration (NIST, ETSI)

Return a JSON array of exactly 15 articles (5 for each topic).
Each article must have the following properties:
- id: a unique string identifier (e.g., a hash or slug based on the title)
- title: the title of the article
- summary: a 2-sentence summary of the article
- url: the URL to the original article
- source: the name of the publication or website
- publishedAt: ISO 8601 date string of when it was published
- category: MUST be exactly one of "Artificial Intelligence", "Electronic Signatures", or "Post-Quantum Cryptography"
- tags: an array of 1-3 relevant string tags (e.g., "eIDAS", "NIST", "ETSI", "PQC", "AI", "Regulation")
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    // Extract JSON from markdown block if present
    const jsonMatch = text.match(/```(?:json)?\n([\s\S]*?)\n```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : text;
    
    const articles: Article[] = JSON.parse(jsonStr);
    
    localStorage.setItem(CACHE_KEY, JSON.stringify({
      timestamp: Date.now(),
      articles
    }));

    return articles;
  } catch (error) {
    console.error("Error fetching news:", error);
    // Return cached data if available, even if expired, as fallback
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      return JSON.parse(cached).articles;
    }
    throw error;
  }
}
