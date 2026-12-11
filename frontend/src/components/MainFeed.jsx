import React, { useState, useEffect } from 'react';
import {
  Github,
  MessageSquare,
  Heart,
  Database,
  Trash2,
  Edit3,
  Code,
  Table,
  Download,
  ExternalLink,
  Send,
  X,
  BarChart3,
  Bookmark,
  FileCode2,
} from 'lucide-react';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { apiFetch } from '../api';

const CATEGORIES = ['Tümü', 'Proje', 'Veri Seti', 'Eğitim', 'Yarışma', 'Araştırma'];

const MainFeed = ({
  searchQuery = '',
  selectedCategory = 'Tümü',
  onSelectCategory,
  selectedTag = '',
  onSelectTag,
  currentUser,
  onEditPost,
  onOpenProfile,
  onOpenAddModal,
}) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [previewData, setPreviewData] = useState({});
  const [openComments, setOpenComments] = useState({});
  const [commentsByPost, setCommentsByPost] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [commentLoading, setCommentLoading] = useState({});

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategory && selectedCategory !== 'Tümü') params.append('category', selectedCategory);
      if (selectedTag) params.append('tag', selectedTag);
      if (searchQuery) params.append('search', searchQuery);
      if (bookmarkedOnly) params.append('bookmarked_only', 'true');
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      const data = await apiFetch(`/feed${queryStr}`);
      setPosts(data || []);
    } catch (err) {
      console.error('Akış yükleme hatası:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPosts();
    }, searchQuery ? 200 : 0);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedTag, searchQuery, bookmarkedOnly]);

  const handleDelete = async (postId) => {
    if (!window.confirm('Bu paylaşımı kalıcı olarak silmek istediğinize emin misiniz?')) return;
    try {
      await apiFetch(`/feed/${postId}`, { method: 'DELETE' });
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      alert(err.message || 'Silme işlemi başarısız.');
    }
  };

  const handleToggleLike = async (postId) => {
    try {
      const res = await apiFetch(`/feed/${postId}/like`, { method: 'POST' });
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, liked_by_me: res.liked, likes_count: res.likes_count }
            : p
        )
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBookmark = async (postId) => {
    try {
      const res = await apiFetch(`/feed/${postId}/bookmark`, { method: 'POST' });
      setPosts((prev) =>
        bookmarkedOnly && !res.bookmarked
          ? prev.filter((p) => p.id !== postId)
          : prev.map((p) => (p.id === postId ? { ...p, bookmarked_by_me: res.bookmarked } : p))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleComments = async (postId) => {
    const willOpen = !openComments[postId];
    setOpenComments((prev) => ({ ...prev, [postId]: willOpen }));
    if (willOpen && !commentsByPost[postId]) {
      setCommentLoading((prev) => ({ ...prev, [postId]: true }));
      try {
        const list = await apiFetch(`/feed/${postId}/comments`);
        setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
      } catch (err) {
        console.error(err);
      } finally {
        setCommentLoading((prev) => ({ ...prev, [postId]: false }));
      }
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    try {
      const newComment = await apiFetch(`/feed/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text }),
      });
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), newComment],
      }));
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments_count: (p.comments_count || 0) + 1 } : p
        )
      );
    } catch (err) {
      alert(err.message || 'Yorum gönderilemedi.');
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      await apiFetch(`/comments/${commentId}`, { method: 'DELETE' });
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
      }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments_count: Math.max(0, (p.comments_count || 1) - 1) } : p
        )
      );
    } catch (err) {
      alert(err.message || 'Yorum silinemedi.');
    }
  };

  const handlePreview = async (postId, fileUrl) => {
    const fileId = fileUrl.split('uploads/')[1];
    if (!fileId) return;

    if (previewData[postId]) {
      setPreviewData((prev) => ({ ...prev, [postId]: null }));
      return;
    }

    try {
      const data = await apiFetch(`/preview/${encodeURIComponent(fileId)}`);
      setPreviewData((prev) => ({ ...prev, [postId]: data }));
    } catch (err) {
      setPreviewData((prev) => ({
        ...prev,
        [postId]: { headers: [], rows: [[err.message || 'Dosya önizlenemedi.']] },
      }));
    }
  };

  const timeSince = (dateStr) => {
    if (!dateStr) return 'az önce';
    const date = new Date(dateStr.endsWith('Z') ? dateStr : `${dateStr}Z`);
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return 'az önce';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} dk önce`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} saat önce`;
    return `${Math.floor(seconds / 86400)} gün önce`;
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      {/* Karşılama & Hızlı Paylaşım Bannerı */}
      {!searchQuery && !selectedTag && selectedCategory === 'Tümü' && (
        <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-blue-500/20 rounded-2xl p-6 relative overflow-hidden">
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">Hoş Geldin, {currentUser?.username} 👋</h2>
              <p className="text-sm text-gray-300">
                Projelerini paylaş, CSV veri setlerini anında analiz et ve takım arkadaşları bul.
              </p>
            </div>
            {onOpenAddModal && (
              <button
                onClick={onOpenAddModal}
                className="bg-accent-blue text-dark-bg font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-[#00B4D8] transition whitespace-nowrap shadow-lg"
              >
                + Yeni Paylaşım
              </button>
            )}
          </div>
          <div className="absolute -right-8 -bottom-8 opacity-15 pointer-events-none hidden sm:block">
            <Database className="w-40 h-40" />
          </div>
        </div>
      )}

      {/* Kategori & Etiket Filtre Çubuğu */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => onSelectCategory && onSelectCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
              selectedCategory === cat && !bookmarkedOnly
                ? 'bg-accent-blue text-dark-bg border-accent-blue'
                : 'bg-dark-card text-gray-300 border-gray-800 hover:border-gray-600'
            }`}
          >
            {cat}
          </button>
        ))}

        <button
          onClick={() => setBookmarkedOnly(!bookmarkedOnly)}
          className={`flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
            bookmarkedOnly
              ? 'bg-amber-400 text-black border-amber-400'
              : 'bg-dark-card text-gray-300 border-gray-800 hover:border-amber-400/60'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${bookmarkedOnly ? 'fill-black' : ''}`} /> Kaydedilenler
        </button>

        {selectedTag && (
          <button
            onClick={() => onSelectTag && onSelectTag('')}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-accent-purple/20 text-accent-purple border border-accent-purple/40 hover:bg-accent-purple/30 transition"
          >
            #{selectedTag} <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {loading && (
        <div className="flex justify-center items-center py-16 text-accent-blue animate-pulse">
          <Code className="w-7 h-7 mr-3 animate-spin" /> Akış yükleniyor...
        </div>
      )}

      {!loading && posts.length === 0 && (
        <div className="text-center text-gray-500 py-16 border border-dashed border-gray-700/50 rounded-2xl bg-gray-900/20">
          {searchQuery || selectedTag
            ? 'Filtrelerinizle eşleşen sonuç bulunamadı.'
            : 'Bu kategoride henüz paylaşım yok. İlk paylaşımı siz yapın!'}
        </div>
      )}

      {!loading &&
        posts.map((post) => {
          const fileUrl = post.file_url || '';
          const fileId = fileUrl.startsWith('uploads/') ? fileUrl.split('uploads/')[1] : '';
          const lowerFile = fileUrl.toLowerCase();
          const isCsv = lowerFile.endsWith('.csv');
          const isPreviewable = isCsv || lowerFile.endsWith('.ipynb') || lowerFile.endsWith('.md') || lowerFile.endsWith('.txt') || lowerFile.endsWith('.json');
          const cleanDesc = (post.description || '').replace(/📌 \[Eklenen Veri Seti \/ Dosya: uploads\/[^\]]+\]/g, '').trim();
          const isOwner = currentUser && post.user_id === currentUser.id;
          const isResource = post.owner?.username === 'Analitika';
          const tagList = (post.tags || '')
            .split(',')
            .map((t) => t.trim().replace(/^#/, ''))
            .filter(Boolean);

          const eda = post.eda_stats || previewData[post.id]?.eda_stats || null;

          return (
            <div
              key={post.id}
              className="bg-dark-card border border-gray-800 rounded-2xl p-6 transition duration-300 relative group shadow-[0_0_20px_rgba(0,0,0,0.25)] hover:border-gray-700"
            >
              {/* Sadece kendi gönderisinde Düzenle & Sil */}
              {isOwner && (
                <div className="absolute top-4 right-4 flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition">
                  {onEditPost && (
                    <button
                      onClick={() => onEditPost(post)}
                      className="text-gray-400 hover:text-accent-blue bg-[#121212] p-2 rounded-xl border border-gray-800 transition"
                      title="Gönderiyi Düzenle"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(post.id)}
                    className="text-gray-400 hover:text-red-500 bg-[#121212] p-2 rounded-xl border border-gray-800 transition"
                    title="Gönderiyi Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Yazar Bilgisi */}
              <div className="flex items-center justify-between mb-4 pr-20">
                <button
                  type="button"
                  onClick={() => onOpenProfile && post.owner?.id && onOpenProfile(post.owner.id)}
                  className="flex items-center space-x-3 text-left group/author"
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm border ${
                      isResource
                        ? 'bg-gradient-to-tr from-[#f09433] to-[#bc1888] border-none'
                        : 'bg-gradient-to-br from-accent-blue/30 to-accent-purple/30 border-gray-600'
                    }`}
                  >
                    {isResource ? 'A' : (post?.owner?.username?.charAt(0).toUpperCase() || 'Ö')}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white group-hover/author:text-accent-blue transition">
                      {post?.owner?.username || 'Öğrenci'}
                    </p>
                    <div className="text-xs text-gray-400 flex items-center space-x-1.5 mt-0.5">
                      <span className={`${isResource ? 'text-accent-blue' : 'text-accent-purple'} font-medium`}>
                        {post?.owner?.university || 'Topluluk'}
                      </span>
                      <span>•</span>
                      <span>{timeSince(post.created_at)}</span>
                    </div>
                  </div>
                </button>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/5 text-gray-300 border border-white/10 uppercase tracking-wider">
                  {post.category || 'Proje'}
                </span>
              </div>

              <h3 className="text-xl font-bold mb-2.5 text-gray-100 leading-tight">{post.title}</h3>
              <p className="text-gray-300 text-sm mb-4 leading-relaxed whitespace-pre-wrap">{cleanDesc}</p>

              {/* Etiketler */}
              {tagList.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {tagList.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => onSelectTag && onSelectTag(tag)}
                      className="text-xs px-2.5 py-1 rounded-md bg-accent-purple/10 text-accent-purple hover:bg-accent-purple/20 transition"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              {/* Ekli Dosya & Çoklu Önizleyici (CSV / Notebook / Markdown) */}
              {fileId && (
                <div className="mb-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {isPreviewable && (
                      <button
                        onClick={() => handlePreview(post.id, fileUrl)}
                        className="flex items-center text-xs font-bold uppercase tracking-wider bg-accent-blue/10 text-accent-blue px-3.5 py-2 rounded-lg hover:bg-accent-blue/20 transition border border-accent-blue/20"
                      >
                        {isCsv ? <Table className="w-4 h-4 mr-2" /> : <FileCode2 className="w-4 h-4 mr-2" />}
                        {previewData[post.id]
                          ? 'Önizlemeyi Gizle'
                          : isCsv
                          ? 'CSV Tablosunu İncele'
                          : lowerFile.endsWith('.ipynb')
                          ? 'Jupyter Notebook Önizle'
                          : 'Dosyayı Önizle'}
                      </button>
                    )}
                    <a
                      href={`/uploads/${encodeURIComponent(fileId)}`}
                      download
                      className="flex items-center text-xs font-semibold bg-gray-800/80 text-gray-200 px-3.5 py-2 rounded-lg hover:bg-gray-700 transition border border-gray-700"
                    >
                      <Download className="w-4 h-4 mr-1.5" /> Dosyayı İndir
                    </a>
                  </div>

                  {previewData[post.id] && (
                    <div className="mt-3 bg-[#121212] border border-gray-700 rounded-xl overflow-x-auto p-4 shadow-inner">
                      {previewData[post.id].type === 'ipynb' ? (
                        <div className="space-y-3">
                          {(previewData[post.id].cells || []).map((cell, idx) => (
                            <div
                              key={idx}
                              className={`rounded-lg p-3 border ${
                                cell.cell_type === 'code'
                                  ? 'bg-[#0b0f17] border-blue-500/20 font-mono text-xs text-sky-200'
                                  : 'bg-dark-card border-gray-800 text-xs text-gray-200'
                              }`}
                            >
                              <span className="text-[10px] uppercase font-bold text-gray-500 block mb-1">
                                {cell.cell_type === 'code' ? `Kod [${idx + 1}]` : 'Markdown'}
                              </span>
                              <pre className="whitespace-pre-wrap break-words">{cell.source}</pre>
                            </div>
                          ))}
                        </div>
                      ) : previewData[post.id].type === 'text' ? (
                        <pre className="text-xs text-gray-200 font-mono whitespace-pre-wrap max-h-80 overflow-y-auto">
                          {previewData[post.id].content}
                        </pre>
                      ) : previewData[post.id].headers?.length > 0 ? (
                        <table className="w-full text-left text-xs text-gray-300">
                          <thead className="text-gray-400 bg-gray-800/60">
                            <tr>
                              {previewData[post.id].headers.map((h, i) => (
                                <th key={i} className="py-2 px-3 whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {previewData[post.id].rows.map((row, r) => (
                              <tr key={r} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                                {row.map((cell, c) => (
                                  <td key={c} className="py-2 px-3 whitespace-nowrap">
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <span className="text-gray-400 text-xs italic p-2 block">
                          {previewData[post.id].rows?.[0]?.[0] || 'Önizleme okunamadı.'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Gerçek CSV EDA İstatistik Özeti */}
              {eda && (
                <div className="bg-[#121212] rounded-xl p-4 mb-4 border border-gray-800 shadow-inner">
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
                    <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center">
                      <BarChart3 className="w-4 h-4 mr-2 text-accent-blue" /> Otomatik CSV EDA Özeti
                    </h4>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-accent-blue font-semibold">
                        {eda.row_count} Satır
                      </span>
                      <span className="px-2 py-0.5 rounded bg-purple-500/10 text-accent-purple font-semibold">
                        {eda.column_count} Sütun
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold">
                        %{eda.completeness_pct} Doluluk
                      </span>
                    </div>
                  </div>

                  {eda.missing_by_column?.length > 0 && (
                    <div className="h-32 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={eda.missing_by_column}>
                          <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 10 }} axisLine={false} tickLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#1E1E1E',
                              borderColor: '#374151',
                              borderRadius: '8px',
                              color: '#fff',
                              fontSize: '12px',
                            }}
                            formatter={(value, name) => [value, name === 'eksik' ? 'Eksik Değer' : 'Tekil Değer']}
                          />
                          <Bar dataKey="unique" fill="#00E5FF" radius={[4, 4, 0, 0]} barSize={18} />
                          <Bar dataKey="eksik" fill="#B388FF" radius={[4, 4, 0, 0]} barSize={18} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {eda.numeric_summary?.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t border-gray-800">
                      {eda.numeric_summary.slice(0, 3).map((num) => (
                        <div key={num.column} className="bg-dark-card rounded-lg p-2.5 border border-gray-800/80">
                          <p className="text-[11px] font-bold text-gray-300 truncate">{num.column}</p>
                          <p className="text-xs text-accent-blue font-semibold mt-0.5">Ort: {num.mean}</p>
                          <p className="text-[10px] text-gray-500">
                            Min: {num.min} • Max: {num.max}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Alt Aksiyon Çubuğu (Gerçek Beğeni & Yorum) */}
              <div className="flex items-center justify-between border-t border-gray-800/60 pt-4 mt-2">
                <div className="flex space-x-6">
                  <button
                    onClick={() => handleToggleLike(post.id)}
                    className={`flex items-center transition text-sm font-medium ${
                      post.liked_by_me ? 'text-red-500' : 'text-gray-400 hover:text-red-400'
                    }`}
                  >
                    <Heart className={`w-4 h-4 mr-1.5 ${post.liked_by_me ? 'fill-red-500' : ''}`} />
                    {post.likes_count || 0}
                  </button>
                  <button
                    onClick={() => handleToggleComments(post.id)}
                    className={`flex items-center transition text-sm font-medium ${
                      openComments[post.id] ? 'text-accent-blue' : 'text-gray-400 hover:text-accent-blue'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 mr-1.5" />
                    {post.comments_count || 0}
                  </button>
                  <button
                    onClick={() => handleToggleBookmark(post.id)}
                    className={`flex items-center transition text-sm font-medium ${
                      post.bookmarked_by_me ? 'text-amber-400' : 'text-gray-400 hover:text-amber-400'
                    }`}
                    title={post.bookmarked_by_me ? 'Kaydedilenlerden Çıkar' : 'Kaydet'}
                  >
                    <Bookmark className={`w-4 h-4 ${post.bookmarked_by_me ? 'fill-amber-400' : ''}`} />
                  </button>
                </div>

                <div className="flex space-x-3">
                  {post.github_url && (
                    <a
                      href={post.github_url.startsWith('http') ? post.github_url : `https://${post.github_url}`}
                      target="_blank"
                      rel="noreferrer"
                      className={`flex items-center ${
                        isResource
                          ? 'bg-accent-blue text-black border-none'
                          : 'bg-gray-800/80 hover:bg-gray-700 text-white border-gray-700'
                      } px-4 py-2 rounded-lg text-xs font-extrabold transition cursor-pointer border`}
                    >
                      {isResource ? <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> : <Github className="w-3.5 h-3.5 mr-1.5" />}
                      {isResource ? 'KAYNAĞA GİT' : 'REPO / LİNK'}
                    </a>
                  )}
                </div>
              </div>

              {/* Genişleyebilir Gerçek Yorumlar Bölümü */}
              {openComments[post.id] && (
                <div className="mt-4 pt-4 border-t border-gray-800/80 space-y-3">
                  {commentLoading[post.id] ? (
                    <p className="text-xs text-gray-500">Yorumlar yükleniyor...</p>
                  ) : (commentsByPost[post.id] || []).length === 0 ? (
                    <p className="text-xs text-gray-500 italic">Henüz yorum yok. İlk yorumu siz yazın!</p>
                  ) : (
                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                      {(commentsByPost[post.id] || []).map((c) => (
                        <div
                          key={c.id}
                          className="bg-[#121212] border border-gray-800 rounded-xl px-3.5 py-2.5 flex justify-between items-start gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-white">{c.author?.username}</span>
                              <span className="text-[10px] text-gray-500">{timeSince(c.created_at)}</span>
                            </div>
                            <p className="text-xs text-gray-300 mt-1">{c.content}</p>
                          </div>
                          {currentUser && c.user_id === currentUser.id && (
                            <button
                              onClick={() => handleDeleteComment(post.id, c.id)}
                              className="text-gray-500 hover:text-red-400 transition p-1"
                              title="Yorumu Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={(e) => handleAddComment(e, post.id)} className="flex gap-2">
                    <input
                      type="text"
                      value={commentInputs[post.id] || ''}
                      onChange={(e) => setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      placeholder="Yorum yaz..."
                      className="flex-1 bg-[#121212] border border-gray-700 rounded-lg px-3 py-2 text-xs text-white focus:border-accent-blue outline-none"
                    />
                    <button
                      type="submit"
                      className="bg-accent-blue text-dark-bg px-3.5 py-2 rounded-lg text-xs font-bold hover:bg-[#00B4D8] transition flex items-center"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          );
        })}
    </div>
  );
};

export default MainFeed;
