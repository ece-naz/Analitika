import React, { useState, useEffect } from 'react';
import { Database, UploadCloud, Table, Download, Trash2, Plus, X, BarChart3 } from 'lucide-react';
import { apiFetch, authHeaders } from '../api';

const DS_CATEGORIES = ['Tümü', 'NLP', 'Görüntü İşleme', 'Finans', 'Sağlık', 'Eğitim', 'Genel'];

const DatasetsView = ({ currentUser }) => {
  const [datasets, setDatasets] = useState([]);
  const [category, setCategory] = useState('Tümü');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [previewMap, setPreviewMap] = useState({});

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [dsCategory, setDsCategory] = useState('Genel');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fetchDatasets = async () => {
    setLoading(true);
    try {
      const q = category !== 'Tümü' ? `?category=${encodeURIComponent(category)}` : '';
      const data = await apiFetch(`/datasets${q}`);
      setDatasets(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatasets();
  }, [category]);

  const handleUploadDataset = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Lütfen bir dosya seçin.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const upRes = await fetch('/upload', {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.detail || 'Dosya yüklenemedi.');

      await apiFetch('/datasets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: desc,
          category: dsCategory,
          file_url: upData.file_url,
        }),
      });

      setName('');
      setDesc('');
      setFile(null);
      setShowForm(false);
      fetchDatasets();
    } catch (err) {
      setError(err.message || 'Veri seti kaydedilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bu veri setini silmek istediğinize emin misiniz?')) return;
    try {
      await apiFetch(`/datasets/${id}`, { method: 'DELETE' });
      setDatasets((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePreview = async (ds) => {
    if (previewMap[ds.id]) {
      setPreviewMap((prev) => ({ ...prev, [ds.id]: null }));
      return;
    }
    const fileId = ds.file_url?.split('uploads/')[1];
    if (!fileId) return;
    try {
      const data = await apiFetch(`/preview/${encodeURIComponent(fileId)}`);
      setPreviewMap((prev) => ({ ...prev, [ds.id]: data }));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/20 rounded-2xl p-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Database className="w-6 h-6 text-accent-blue" /> Eğitim & Veri Seti Havuzu
          </h2>
          <p className="text-sm text-gray-300 mt-1">
            CSV veri setleri, ders notları ve çalışma materyallerini paylaşın; CSV dosyaları otomatik analiz edilir.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-accent-blue text-dark-bg font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-[#00B4D8] transition flex items-center justify-center gap-1.5 whitespace-nowrap"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Formu Kapat' : 'Veri Seti / Not Yükle'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleUploadDataset} className="bg-dark-card border border-gray-700 rounded-2xl p-6 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-accent-purple" /> Yeni Veri Seti / Kaynak Ekle
          </h3>
          {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-300 text-xs">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Veri Seti / Ders Notu Adı"
              className="bg-[#121212] border border-gray-700 rounded-lg p-3 text-sm text-white outline-none focus:border-accent-blue"
            />
            <select
              value={dsCategory}
              onChange={(e) => setDsCategory(e.target.value)}
              className="bg-[#121212] border border-gray-700 rounded-lg p-3 text-sm text-white outline-none focus:border-accent-blue"
            >
              {DS_CATEGORIES.filter((c) => c !== 'Tümü').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Kısa açıklama, sütun bilgileri veya kullanım amacı..."
            className="w-full bg-[#121212] border border-gray-700 rounded-lg p-3 text-sm text-white outline-none focus:border-accent-blue h-20 resize-none"
          />
          <input
            required
            type="file"
            accept=".csv,.json,.txt,.md,.pdf,.ipynb,.xlsx,.parquet"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2 text-xs text-gray-300 file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-gray-800 file:text-accent-blue cursor-pointer"
          />
          <button
            type="submit"
            disabled={submitting}
            className="bg-accent-blue text-dark-bg font-bold text-sm px-6 py-2.5 rounded-lg hover:bg-[#00B4D8] transition disabled:opacity-50"
          >
            {submitting ? 'Yükleniyor ve Analiz Ediliyor...' : 'Havuzda Yayınla'}
          </button>
        </form>
      )}

      {/* Kategori Filtresi */}
      <div className="flex flex-wrap gap-2">
        {DS_CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
              category === c
                ? 'bg-accent-purple text-white border-accent-purple'
                : 'bg-dark-card text-gray-300 border-gray-800 hover:border-gray-600'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-gray-400 py-12">Yükleniyor...</p>
      ) : datasets.length === 0 ? (
        <div className="text-center text-gray-500 py-16 border border-dashed border-gray-700/60 rounded-2xl">
          Bu kategoride henüz veri seti yok. İlk CSV veya ders notunu yükleyerek başlayın!
        </div>
      ) : (
        <div className="space-y-4">
          {datasets.map((ds) => {
            const fileId = ds.file_url?.split('uploads/')[1] || '';
            const isCsv = ds.file_url?.toLowerCase().endsWith('.csv');
            return (
              <div key={ds.id} className="bg-dark-card border border-gray-800 rounded-2xl p-5 space-y-3">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-accent-purple/15 text-accent-purple uppercase">
                        {ds.category}
                      </span>
                      <span className="text-xs text-gray-400">
                        {ds.owner?.username} • {ds.owner?.university || 'Topluluk'}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white mt-1.5">{ds.name}</h3>
                    {ds.description && <p className="text-sm text-gray-300 mt-1">{ds.description}</p>}
                  </div>
                  {currentUser && ds.user_id === currentUser.id && (
                    <button
                      onClick={() => handleDelete(ds.id)}
                      className="text-gray-500 hover:text-red-400 p-2 rounded-lg bg-[#121212]"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {ds.eda_stats && (
                  <div className="flex flex-wrap items-center gap-2 text-xs bg-[#121212] p-3 rounded-xl border border-gray-800">
                    <BarChart3 className="w-4 h-4 text-accent-blue mr-1" />
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-accent-blue font-semibold">
                      {ds.eda_stats.row_count} Satır
                    </span>
                    <span className="px-2 py-0.5 rounded bg-purple-500/10 text-accent-purple font-semibold">
                      {ds.eda_stats.column_count} Sütun
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold">
                      %{ds.eda_stats.completeness_pct} Doluluk
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  {isCsv && (
                    <button
                      onClick={() => handlePreview(ds)}
                      className="flex items-center text-xs font-bold bg-accent-blue/10 text-accent-blue px-3.5 py-2 rounded-lg hover:bg-accent-blue/20 transition border border-accent-blue/20"
                    >
                      <Table className="w-4 h-4 mr-1.5" />
                      {previewMap[ds.id] ? 'Tabloyu Gizle' : 'CSV Önizle'}
                    </button>
                  )}
                  {fileId && (
                    <a
                      href={`/uploads/${encodeURIComponent(fileId)}`}
                      download
                      className="flex items-center text-xs font-semibold bg-gray-800 text-gray-200 px-3.5 py-2 rounded-lg hover:bg-gray-700 transition"
                    >
                      <Download className="w-4 h-4 mr-1.5" /> İndir
                    </a>
                  )}
                </div>

                {previewMap[ds.id]?.headers?.length > 0 && (
                  <div className="bg-[#121212] border border-gray-700 rounded-xl overflow-x-auto p-3">
                    <table className="w-full text-left text-xs text-gray-300">
                      <thead className="text-gray-400 bg-gray-800/60">
                        <tr>
                          {previewMap[ds.id].headers.map((h, i) => (
                            <th key={i} className="py-1.5 px-2.5 whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewMap[ds.id].rows.map((row, r) => (
                          <tr key={r} className="border-b border-gray-800/40">
                            {row.map((cell, c) => (
                              <td key={c} className="py-1.5 px-2.5 whitespace-nowrap">{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DatasetsView;
