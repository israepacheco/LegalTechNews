import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { fetchNews } from '../services/newsService';
import { Article, Category } from '../types';
import { Search, RefreshCw, Moon, Sun, LogIn, LogOut, Bookmark, FileText } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import NewsCard from './NewsCard';
import NewsDetailModal from './NewsDetailModal';
import { db } from '../firebase';
import { collection, query, where, onSnapshot, setDoc, deleteDoc, doc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../lib/firestoreError';

export default function Dashboard() {
  const { user, isAuthReady, login, logout } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [darkMode, setDarkMode] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const loadNews = async (force = false) => {
    setLoading(true);
    try {
      const data = await fetchNews(force);
      setArticles(data);
      setLastUpdated(new Date());
      if (force) toast.success('News updated successfully');
    } catch (error) {
      toast.error('Failed to fetch news');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNews();
  }, []);

  useEffect(() => {
    if (isAuthReady && user) {
      const q = query(collection(db, 'favorites'), where('userId', '==', user.uid));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const favs = new Set<string>();
        snapshot.docs.forEach(doc => {
          favs.add(doc.data().articleId);
        });
        setFavorites(favs);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, 'favorites');
      });
      return () => unsubscribe();
    } else {
      setFavorites(new Set());
    }
  }, [user, isAuthReady]);

  const toggleFavorite = async (article: Article) => {
    if (!user) {
      toast.error('Please log in to save articles');
      return;
    }

    const favId = `${user.uid}_${article.id}`;
    const isFav = favorites.has(article.id);

    try {
      if (isFav) {
        await deleteDoc(doc(db, 'favorites', favId));
        toast.success('Removed from favorites');
      } else {
        await setDoc(doc(db, 'favorites', favId), {
          userId: user.uid,
          articleId: article.id,
          title: article.title,
          summary: article.summary,
          url: article.url,
          source: article.source,
          publishedAt: article.publishedAt,
          category: article.category,
          tags: article.tags,
          savedAt: new Date()
        });
        toast.success('Saved to favorites');
      }
    } catch (error) {
      handleFirestoreError(error, isFav ? OperationType.DELETE : OperationType.CREATE, `favorites/${favId}`);
    }
  };

  const [sortBy, setSortBy] = useState<'date' | 'relevance'>('date');

  const filteredArticles = useMemo(() => {
    let result = articles.filter(article => {
      const matchesSearch = article.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            article.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            article.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory = activeCategory === 'All' || article.category === activeCategory;
      const matchesFavorites = showFavoritesOnly ? favorites.has(article.id) : true;
      
      return matchesSearch && matchesCategory && matchesFavorites;
    });

    if (sortBy === 'date') {
      result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    } else if (sortBy === 'relevance' && searchQuery) {
      // Simple relevance: exact matches in title first, then summary
      result.sort((a, b) => {
        const aTitleMatch = a.title.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0;
        const bTitleMatch = b.title.toLowerCase().includes(searchQuery.toLowerCase()) ? 1 : 0;
        return bTitleMatch - aTitleMatch;
      });
    }

    return result;
  }, [articles, searchQuery, activeCategory, showFavoritesOnly, favorites, sortBy]);

  const featuredArticle = filteredArticles.length > 0 ? filteredArticles[0] : null;
  const gridArticles = filteredArticles.length > 0 ? filteredArticles.slice(1) : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 transition-colors duration-200">
      {/* Header */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <FileText size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight hidden sm:block">LegalTech News</h1>
          </div>

          <div className="flex-1 max-w-xl mx-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search news, tags, or topics..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-full bg-slate-100 dark:bg-slate-800 border-transparent focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 dark:focus:ring-blue-900 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            
            {user ? (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
                  className={`p-2 rounded-full transition-colors ${showFavoritesOnly ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                  title="Saved Articles"
                >
                  <Bookmark size={20} className={showFavoritesOnly ? "fill-current" : ""} />
                </button>
                <div className="hidden sm:flex items-center gap-2">
                  <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.email}`} alt="User" className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700" />
                </div>
                <button onClick={logout} className="p-2 text-slate-500 hover:text-red-500 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" title="Log out">
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <button 
                onClick={login}
                className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full font-medium hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors"
              >
                <LogIn size={18} />
                <span className="hidden sm:inline">Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Controls & Filters */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div className="flex overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto hide-scrollbar gap-2">
            {(['All', 'Artificial Intelligence', 'Electronic Signatures', 'Post-Quantum Cryptography'] as Category[]).map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeCategory === cat 
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' 
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {cat === 'All' ? 'All Topics' : cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value as 'date' | 'relevance')}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="date">Latest</option>
              <option value="relevance">Relevance</option>
            </select>
            {lastUpdated && (
              <span className="hidden sm:inline">Updated {formatDistanceToNow(lastUpdated, { addSuffix: true })}</span>
            )}
            <button 
              onClick={() => loadNews(true)} 
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {loading && articles.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="bg-white dark:bg-slate-800 rounded-xl h-64 animate-pulse border border-slate-200 dark:border-slate-700"></div>
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 mb-4">
              <Search className="text-slate-400" size={24} />
            </div>
            <h3 className="text-lg font-medium mb-2">No articles found</h3>
            <p className="text-slate-500 dark:text-slate-400">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Featured Article */}
            {featuredArticle && (
              <section>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">Featured Story</h2>
                <div 
                  className="group relative bg-white dark:bg-slate-800 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col md:flex-row"
                  onClick={() => setSelectedArticle(featuredArticle)}
                >
                  <div className="md:w-2/5 bg-slate-100 dark:bg-slate-900 relative overflow-hidden">
                    <img 
                      src={`https://picsum.photos/seed/${featuredArticle.id}/800/600`} 
                      alt="Featured" 
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent md:bg-gradient-to-r md:from-transparent md:to-black/10"></div>
                    <div className="absolute bottom-4 left-4 md:hidden">
                      <span className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-full uppercase tracking-wider">
                        {featuredArticle.category}
                      </span>
                    </div>
                  </div>
                  <div className="p-6 md:p-8 md:w-3/5 flex flex-col justify-center">
                    <div className="hidden md:flex items-center gap-2 mb-4">
                      <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-bold rounded-full uppercase tracking-wider">
                        {featuredArticle.category}
                      </span>
                      <span className="text-sm text-slate-500 dark:text-slate-400">
                        {new Date(featuredArticle.publishedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="text-2xl md:text-3xl font-bold mb-3 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {featuredArticle.title}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 mb-6 line-clamp-3 text-lg">
                      {featuredArticle.summary}
                    </p>
                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900 dark:text-white">{featuredArticle.source}</span>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); toggleFavorite(featuredArticle); }}
                        className={`p-2 rounded-full transition-colors ${favorites.has(featuredArticle.id) ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                      >
                        <Bookmark size={20} className={favorites.has(featuredArticle.id) ? "fill-current" : ""} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Grid Articles */}
            {gridArticles.length > 0 && (
              <section>
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">Latest News</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {gridArticles.map(article => (
                    <NewsCard 
                      key={article.id} 
                      article={article} 
                      onClick={() => setSelectedArticle(article)}
                      isFavorite={favorites.has(article.id)}
                      onToggleFavorite={() => toggleFavorite(article)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {selectedArticle && (
        <NewsDetailModal 
          article={selectedArticle} 
          onClose={() => setSelectedArticle(null)} 
          isFavorite={favorites.has(selectedArticle.id)}
          onToggleFavorite={() => toggleFavorite(selectedArticle)}
        />
      )}
    </div>
  );
}
