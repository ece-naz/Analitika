import React, { useState, useEffect } from 'react';
import { X, Globe, UploadCloud, Tag, Layers, CheckCircle2 } from 'lucide-react';
import { apiFetch, authHeaders } from '../api';

const CATEGORIES = ['Proje', 'Veri Seti', 'Eğitim', 'Yarışma', 'Araştırma'];

const CreatePostModal = ({ isOpen, onClose, onPostCreated, editingPost = null }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [category, setCategory] = useState('Proje');
  const [tags, setTags] = useState('');
  const [existingFileUrl, setExistingFileUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingPost) {
      setTitle(editingPost.title || '');
      setDescription(editingPost.description || '');
      setGithubUrl(editingPost.github_url || '');
      setCategory(editingPost.category || 'Proje');
      setTags(editingPost.tags || '');
      setExistingFileUrl(editingPost.file_url || '');
      setSelectedFile(null);
    } else {
      setTitle('');
      setDescription('');
      setGithubUrl('');
      setCategory('Proje');
      setTags('');
      setExistingFileUrl('');
      setSelectedFile(null);
    }
    setError('');
  }, [editingPost, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      let finalFileUrl = existingFileUrl;

      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const uploadRes = await fetch('/upload', {
          method: 'POST',
          headers: authHeaders(),
          body: formData,
        });
        const uData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uData.detail || 'Dosya yüklenemedi.');
        }
        finalFileUrl = uData.file_url;
      }

      const payload = {
        title,
        description,
        github_url: githubUrl,
        category,
        tags,
        file_url: finalFileUrl,
      };

      if (editingPost) {
        await apiFetch(`/feed/${editingPost.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/feed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      onPostCreated();
      onClose();
    } catch (err) {
      setError(err.message || 'İşlem sırasında bir hata oluştu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#000000dd] backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-dark-card border border-gray-700 rounded-2xl p-6 w-full max-w-xl relative shadow-2xl max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white transition">
          <X className="w-6 h-6" />
        </button>
        <h2 className="text-2xl font-bold text-white mb-1">
          {editingPost ? 'Paylaşımı Düzenle' : 'Yeni Paylaşım Oluştur'}
        </h2>
        <p className="text-xs text-gray-400 mb-5">
          CSV yüklerseniz Analitika otomatik olarak EDA istatistikleri ve grafik oluşturur.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center">
                <Layers className="w-3.5 h-3.5 mr-1 text-accent-blue" /> Kategori
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white focus:border-accent-blue outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center">
                <Tag className="w-3.5 h-3.5 mr-1 text-accent-purple" /> Etiketler (virgülle)
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white focus:border-accent-blue outline-none"
                placeholder="Örn: NLP, PyTorch, RAG"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">Proje / Çalışma Başlığı</label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#121212] border border-gray-700 rounded-lg p-3 text-sm text-white focus:border-accent-blue outline-none transition"
              placeholder="Örn: Türkçe Duygu Analizi (BERTurk)"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">Detaylı Açıklama</label>
            <textarea
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#121212] border border-gray-700 rounded-lg p-3 text-sm text-white focus:border-accent-blue outline-none transition h-28 resize-none"
              placeholder="Modelinizi, kullandığınız algoritmaları, metrikleri veya veri seti bulgularınızı yazın..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center">
              <Globe className="w-3.5 h-3.5 mr-1 text-gray-400" /> GitHub / Kaggle / Kaynak Linki
            </label>
            <input
              type="text"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white focus:border-accent-blue outline-none transition"
              placeholder="https://github.com/..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5 flex items-center">
              <UploadCloud className="w-3.5 h-3.5 mr-1 text-accent-blue" /> Dosya / Veri Seti Yükle (CSV, PDF, IPYNB, JSON — Max 15 MB)
            </label>
            <input
              type="file"
              accept=".csv,.json,.txt,.md,.pdf,.ipynb,.xlsx,.parquet,.png,.jpg,.jpeg"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2 text-xs text-gray-300 outline-none file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-800 file:text-accent-blue cursor-pointer hover:file:bg-gray-700"
            />
            {existingFileUrl && !selectedFile && (
              <p className="mt-1.5 text-xs text-emerald-400 flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Mevcut ekli dosya: {existingFileUrl.split('/').pop()}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-accent-blue text-dark-bg font-bold py-3 mt-2 rounded-lg hover:bg-[#00B4D8] transition disabled:opacity-50"
          >
            {isSubmitting ? 'Kaydediliyor...' : editingPost ? 'Değişiklikleri Kaydet' : 'Ağında Paylaş'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreatePostModal;
