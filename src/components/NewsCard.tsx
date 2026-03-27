import React from 'react';
import { Article } from '../types';
import { Bookmark, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface NewsCardProps {
  article: Article;
  onClick: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export default function NewsCard({ article, onClick, isFavorite, onToggleFavorite }: NewsCardProps) {
  return (
    <div 
      className="group flex flex-col bg-white dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer h-full"
      onClick={onClick}
    >
      <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-slate-900">
        <img 
          src={`https://picsum.photos/seed/${article.id}/400/300`} 
          alt={article.title} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute top-3 right-3">
          <span className="px-2.5 py-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-xs font-bold rounded-md uppercase tracking-wider text-slate-800 dark:text-slate-200 shadow-sm">
            {article.category}
          </span>
        </div>
      </div>
      
      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between mb-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">{article.source}</span>
          <span>
            {(() => {
              try {
                return formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true });
              } catch (e) {
                return article.publishedAt;
              }
            })()}
          </span>
        </div>
        
        <h3 className="text-lg font-bold mb-2 text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
          {article.title}
        </h3>
        
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4 line-clamp-3 flex-1">
          {article.summary}
        </p>
        
        <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100 dark:border-slate-700">
          <div className="flex flex-wrap gap-1.5">
            {article.tags.slice(0, 2).map(tag => (
              <span key={tag} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs rounded-md">
                #{tag}
              </span>
            ))}
            {article.tags.length > 2 && (
              <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs rounded-md">
                +{article.tags.length - 2}
              </span>
            )}
          </div>
          
          <button 
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
            className={`p-1.5 rounded-full transition-colors ${isFavorite ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Bookmark size={18} className={isFavorite ? "fill-current" : ""} />
          </button>
        </div>
      </div>
    </div>
  );
}
