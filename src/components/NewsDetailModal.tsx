import React, { useEffect, useRef } from 'react';
import { Article } from '../types';
import { X, ExternalLink, Bookmark, Download, Share2 } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import html2pdf from 'html2pdf.js';

interface NewsDetailModalProps {
  article: Article;
  onClose: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export default function NewsDetailModal({ article, onClose, isFavorite, onToggleFavorite }: NewsDetailModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    
    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'auto';
    };
  }, [onClose]);

  const handleExportPDF = () => {
    if (!contentRef.current) return;
    
    toast.loading('Generating PDF...', { id: 'pdf-export' });
    
    const opt = {
      margin:       10,
      filename:     `${article.title.substring(0, 30).replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`,
      image:        { type: 'jpeg' as const, quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(contentRef.current).save().then(() => {
      toast.success('PDF downloaded successfully', { id: 'pdf-export' });
    }).catch(() => {
      toast.error('Failed to generate PDF', { id: 'pdf-export' });
    });
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: article.title,
        text: article.summary,
        url: article.url,
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(article.url);
      toast.success('Link copied to clipboard');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      ></div>
      
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden flex flex-col transform transition-all">
        {/* Header Actions */}
        <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-full uppercase tracking-wider">
              {article.category}
            </span>
          </div>
          <div className="flex items-center gap-1 sm:gap-2">
            <button 
              onClick={onToggleFavorite}
              className={`p-2 rounded-full transition-colors ${isFavorite ? 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
              title={isFavorite ? "Remove from favorites" : "Save article"}
            >
              <Bookmark size={20} className={isFavorite ? "fill-current" : ""} />
            </button>
            <button 
              onClick={handleExportPDF}
              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              title="Export to PDF"
            >
              <Download size={20} />
            </button>
            <button 
              onClick={handleShare}
              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              title="Share"
            >
              <Share2 size={20} />
            </button>
            <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1"></div>
            <button 
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              title="Close"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1 p-6 sm:p-8 custom-scrollbar" ref={contentRef}>
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400 mb-6 font-medium">
              <span>{article.source}</span>
              <span>•</span>
              <span>
                {(() => {
                  try {
                    return format(new Date(article.publishedAt), 'MMMM d, yyyy');
                  } catch (e) {
                    return article.publishedAt;
                  }
                })()}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
              {article.title}
            </h1>

            <div className="w-full h-64 sm:h-80 rounded-xl overflow-hidden mb-8 bg-slate-100 dark:bg-slate-800">
              <img 
                src={`https://picsum.photos/seed/${article.id}/800/400`} 
                alt={article.title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="prose prose-slate dark:prose-invert max-w-none mb-10">
              <p className="text-lg leading-relaxed text-slate-700 dark:text-slate-300">
                {article.summary}
              </p>
              
              <div className="mt-8 p-6 bg-blue-50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/30">
                <h3 className="text-blue-800 dark:text-blue-300 font-semibold mb-2 flex items-center gap-2">
                  <ExternalLink size={18} />
                  Read Full Article
                </h3>
                <p className="text-blue-600 dark:text-blue-400 text-sm mb-4">
                  This is a summary. To read the complete legal analysis or news report, please visit the original source.
                </p>
                <a 
                  href={article.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                >
                  Visit {article.source}
                </a>
              </div>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-6 mt-8">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-3 uppercase tracking-wider">Related Tags</h4>
              <div className="flex flex-wrap gap-2">
                {article.tags.map(tag => (
                  <span key={tag} className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm rounded-lg border border-slate-200 dark:border-slate-700">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
