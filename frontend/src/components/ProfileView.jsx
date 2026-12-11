import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Heart,
  FolderGit2,
  Database,
  Edit3,
  Check,
  X,
  Github,
  Linkedin,
  ExternalLink,
  RefreshCw,
  Unlink,
  Star,
  Share2,
  Link2,
  Lock,
} from 'lucide-react';
import { apiFetch } from '../api';

const ProfileView = ({ userId, currentUser, onUserUpdated }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState({
    username: '',
    university: '',
    fields_of_interest: '',
    bio: '',
    github_handle: '',
    linkedin_url: '',
    linkedin_headline: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // GitHub & LinkedIn connect states
  const [ghInput, setGhInput] = useState('');
  const [ghLoading, setGhLoading] = useState(false);
  const [liInput, setLiInput] = useState('');
  const [liHeadline, setLiHeadline] = useState('');
  const [liLoading, setLiLoading] = useState(false);
  const [socialMsg, setSocialMsg] = useState('');
  const [pwdForm, setPwdForm] = useState({ current_password: '', new_password: '' });
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdLoading(true);
    setPwdMsg('');
    try {
      const res = await apiFetch('/auth/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pwdForm),
      });
      setPwdMsg(res.message || 'Şifre güncellendi.');
      setPwdForm({ current_password: '', new_password: '' });
    } catch (err) {
      setPwdMsg(`Hata: ${err.message}`);
    } finally {
      setPwdLoading(false);
    }
  };

  const targetId = userId || currentUser?.id;
  const isMe = currentUser && targetId === currentUser.id;

  const loadProfile = async () => {
    if (!targetId) return;
    setLoading(true);
    try {
      const data = await apiFetch(`/users/${targetId}`);
      setProfile(data);
      setForm({
        username: data.user.username || '',
        university: data.user.university || '',
        fields_of_interest: data.user.fields_of_interest || '',
        bio: data.user.bio || '',
        github_handle: data.user.github_handle || '',
        linkedin_url: data.user.linkedin_url || '',
        linkedin_headline: data.user.linkedin_headline || '',
      });
      setGhInput(data.user.github_handle || '');
      setLiInput(data.user.linkedin_url || '');
      setLiHeadline(data.user.linkedin_headline || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [targetId]);

  const syncLocalUser = (updatedUser) => {
    localStorage.setItem('analitika_user', JSON.stringify(updatedUser));
    if (onUserUpdated) onUserUpdated(updatedUser);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await apiFetch('/auth/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      syncLocalUser(updated);
      setEditing(false);
      loadProfile();
    } catch (err) {
      setError(err.message || 'Profil güncellenemedi.');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectGitHub = async (e) => {
    e?.preventDefault();
    if (!ghInput.trim()) return;
    setGhLoading(true);
    setSocialMsg('');
    try {
      const updated = await apiFetch('/auth/connect/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ github_handle: ghInput.trim() }),
      });
      syncLocalUser(updated);
      setSocialMsg('GitHub hesabı başarıyla bağlandı ve repolar senkronize edildi!');
      loadProfile();
    } catch (err) {
      setSocialMsg(`Hata: ${err.message}`);
    } finally {
      setGhLoading(false);
    }
  };

  const handleConnectLinkedIn = async (e) => {
    e.preventDefault();
    if (!liInput.trim()) return;
    setLiLoading(true);
    setSocialMsg('');
    try {
      const updated = await apiFetch('/auth/connect/linkedin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linkedin_url: liInput.trim(), linkedin_headline: liHeadline.trim() }),
      });
      syncLocalUser(updated);
      setSocialMsg('LinkedIn profili başarıyla bağlandı!');
      loadProfile();
    } catch (err) {
      setSocialMsg(`Hata: ${err.message}`);
    } finally {
      setLiLoading(false);
    }
  };

  const handleDisconnect = async (provider) => {
    if (!window.confirm(`${provider === 'github' ? 'GitHub' : 'LinkedIn'} bağlantısını kaldırmak istiyor musunuz?`)) return;
    try {
      const updated = await apiFetch(`/auth/connect/${provider}`, { method: 'DELETE' });
      syncLocalUser(updated);
      setSocialMsg(`${provider === 'github' ? 'GitHub' : 'LinkedIn'} bağlantısı kaldırıldı.`);
      loadProfile();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleShareRepoToFeed = async (repo) => {
    try {
      await apiFetch('/feed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: repo.name,
          description: repo.description || `${repo.name} GitHub projemi Analitika topluluğu ile paylaşıyorum.`,
          github_url: repo.html_url,
          category: 'Proje',
          tags: [repo.language, 'GitHub', 'OpenSource'].filter(Boolean).join(', '),
        }),
      });
      setSocialMsg(`"${repo.name}" reposu Ana Akış'ta paylaşıldı!`);
      loadProfile();
    } catch (err) {
      alert(err.message || 'Repo paylaşılamadı.');
    }
  };

  if (loading) {
    return <p className="text-center text-gray-400 py-16">Profil yükleniyor...</p>;
  }

  if (!profile) {
    return <p className="text-center text-gray-500 py-16">Kullanıcı profili bulunamadı.</p>;
  }

  const { user, projects_count, datasets_count, total_likes_received, projects } = profile;
  const ghData = user.github_data || null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      {/* Profil Üst Kartı */}
      <div className="bg-dark-card border border-gray-800 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            {ghData?.avatar_url ? (
              <img
                src={ghData.avatar_url}
                alt={user.username}
                className="w-16 h-16 rounded-2xl object-cover border border-gray-700 flex-shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-accent-purple to-accent-blue flex items-center justify-center text-white font-extrabold text-2xl flex-shrink-0">
                {user.username?.charAt(0).toUpperCase() || 'Ö'}
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-white">{user.username}</h2>
              <p className="text-sm text-accent-blue flex items-center gap-1.5 mt-0.5">
                <GraduationCap className="w-4 h-4" /> {user.university || 'Üniversite belirtilmemiş'}
              </p>
              {user.linkedin_headline && (
                <p className="text-xs text-sky-400 font-medium mt-1">{user.linkedin_headline}</p>
              )}
              {user.bio && <p className="text-sm text-gray-300 mt-2 max-w-xl">{user.bio}</p>}

              {user.fields_of_interest && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {user.fields_of_interest.split(',').map((f, i) => (
                    <span key={i} className="text-xs px-2.5 py-0.5 rounded-full bg-accent-purple/15 text-accent-purple">
                      {f.trim()}
                    </span>
                  ))}
                </div>
              )}

              {/* Sosyal Bağlantı Rozetleri */}
              <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
                {user.github_handle && (
                  <a
                    href={`https://github.com/${user.github_handle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#161b22] border border-gray-700 text-gray-200 hover:border-white transition"
                  >
                    <Github className="w-3.5 h-3.5" /> @{user.github_handle}
                    <ExternalLink className="w-3 h-3 text-gray-400" />
                  </a>
                )}
                {user.linkedin_url && (
                  <a
                    href={user.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#0A66C2]/20 border border-[#0A66C2]/50 text-sky-300 hover:bg-[#0A66C2]/30 transition"
                  >
                    <Linkedin className="w-3.5 h-3.5" /> LinkedIn Profili
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {isMe && (
            <button
              onClick={() => setEditing(!editing)}
              className="bg-gray-800 hover:bg-gray-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition flex items-center gap-1.5 self-start"
            >
              {editing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
              {editing ? 'İptal' : 'Profili Düzenle'}
            </button>
          )}
        </div>

        {/* İstatistikler */}
        <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-gray-800">
          <div className="bg-[#121212] rounded-xl p-3.5 text-center border border-gray-800">
            <FolderGit2 className="w-5 h-5 text-accent-blue mx-auto mb-1" />
            <p className="text-xl font-bold text-white">{projects_count}</p>
            <p className="text-[11px] text-gray-400">Paylaşım</p>
          </div>
          <div className="bg-[#121212] rounded-xl p-3.5 text-center border border-gray-800">
            <Database className="w-5 h-5 text-accent-purple mx-auto mb-1" />
            <p className="text-xl font-bold text-white">{datasets_count}</p>
            <p className="text-[11px] text-gray-400">Veri Seti</p>
          </div>
          <div className="bg-[#121212] rounded-xl p-3.5 text-center border border-gray-800">
            <Heart className="w-5 h-5 text-red-400 mx-auto mb-1" />
            <p className="text-xl font-bold text-white">{total_likes_received}</p>
            <p className="text-[11px] text-gray-400">Alınan Beğeni</p>
          </div>
        </div>

        {/* Profil Düzenleme Formu */}
        {editing && (
          <form onSubmit={handleSave} className="mt-6 pt-5 border-t border-gray-800 space-y-3">
            {error && <div className="p-2.5 rounded bg-red-500/10 text-red-300 text-xs">{error}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="Ad Soyad"
                className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
              <input
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                placeholder="Üniversite"
                className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
              <input
                value={form.fields_of_interest}
                onChange={(e) => setForm({ ...form, fields_of_interest: e.target.value })}
                placeholder="İlgi Alanları (virgülle)"
                className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
              <input
                value={form.linkedin_headline}
                onChange={(e) => setForm({ ...form, linkedin_headline: e.target.value })}
                placeholder="Unvan (Örn: Veri Bilimi Öğrencisi @ İTÜ)"
                className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
            </div>
            <textarea
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Kısa biyografi..."
              className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue h-20 resize-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="bg-accent-blue text-dark-bg font-bold text-xs px-5 py-2.5 rounded-lg hover:bg-[#00B4D8] transition flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> {saving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </form>
        )}
      </div>

      {/* Bağlı Hesaplar: GitHub & LinkedIn Entegrasyonu */}
      {isMe && (
        <div className="bg-dark-card border border-gray-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Link2 className="w-5 h-5 text-accent-blue" /> Bağlı Hesaplar (GitHub & LinkedIn)
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                GitHub repolarınızı otomatik çekip tek tıkla paylaşın, LinkedIn profilinizi doğrulayın.
              </p>
            </div>
          </div>

          {socialMsg && (
            <div
              className={`p-3 rounded-xl text-xs border ${
                socialMsg.startsWith('Hata:')
                  ? 'bg-red-500/10 border-red-500/30 text-red-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              {socialMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* GitHub Bağlantı Kartı */}
            <div className="bg-[#121212] border border-gray-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Github className="w-5 h-5 text-white" />
                  <span className="font-bold text-sm text-white">GitHub</span>
                </div>
                {user.github_handle ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                    Bağlı (@{user.github_handle})
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-800 text-gray-400">
                    Bağlı Değil
                  </span>
                )}
              </div>

              <form onSubmit={handleConnectGitHub} className="space-y-2.5">
                <input
                  type="text"
                  value={ghInput}
                  onChange={(e) => setGhInput(e.target.value)}
                  placeholder="GitHub kullanıcı adı veya link (örn: torvalds)"
                  className="w-full bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={ghLoading}
                    className="flex-1 bg-white text-black font-bold text-xs py-2 rounded-lg hover:bg-gray-200 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${ghLoading ? 'animate-spin' : ''}`} />
                    {user.github_handle ? 'Güncelle & Repoları Çek' : 'GitHub Bağla'}
                  </button>
                  {user.github_handle && (
                    <button
                      type="button"
                      onClick={() => handleDisconnect('github')}
                      className="px-3 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition"
                      title="Bağlantıyı Kaldır"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* LinkedIn Bağlantı Kartı */}
            <div className="bg-[#121212] border border-gray-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Linkedin className="w-5 h-5 text-[#0A66C2]" />
                  <span className="font-bold text-sm text-white">LinkedIn</span>
                </div>
                {user.linkedin_url ? (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                    Bağlı
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-800 text-gray-400">
                    Bağlı Değil
                  </span>
                )}
              </div>

              <form onSubmit={handleConnectLinkedIn} className="space-y-2.5">
                <input
                  type="text"
                  value={liInput}
                  onChange={(e) => setLiInput(e.target.value)}
                  placeholder="LinkedIn URL veya kullanıcı adı (linkedin.com/in/...)"
                  className="w-full bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-[#0A66C2]"
                />
                <input
                  type="text"
                  value={liHeadline}
                  onChange={(e) => setLiHeadline(e.target.value)}
                  placeholder="Başlık / Unvan (Opsiyonel)"
                  className="w-full bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-[#0A66C2]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={liLoading}
                    className="flex-1 bg-[#0A66C2] text-white font-bold text-xs py-2 rounded-lg hover:bg-[#004182] transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Linkedin className="w-3.5 h-3.5" />
                    {user.linkedin_url ? 'LinkedIn Güncelle' : 'LinkedIn Bağla'}
                  </button>
                  {user.linkedin_url && (
                    <button
                      type="button"
                      onClick={() => handleDisconnect('linkedin')}
                      className="px-3 py-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition"
                      title="Bağlantıyı Kaldır"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Senkronize Edilen GitHub Repoları */}
      {ghData?.repos?.length > 0 && (
        <div className="bg-dark-card border border-gray-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Github className="w-4 h-4 text-accent-blue" /> GitHub Repoları ({ghData.public_repos} Public Repo • {ghData.followers} Takipçi)
            </h3>
            <a
              href={ghData.html_url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-accent-blue hover:underline flex items-center gap-1"
            >
              Tümünü Gör <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ghData.repos.map((repo) => (
              <div key={repo.name} className="bg-[#121212] border border-gray-800 rounded-xl p-4 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-sm text-accent-blue hover:underline truncate"
                    >
                      {repo.name}
                    </a>
                    <span className="text-[11px] text-amber-400 flex items-center gap-1 flex-shrink-0">
                      <Star className="w-3 h-3 fill-amber-400" /> {repo.stargazers_count}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                    {repo.description || 'Açıklama bulunmuyor.'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-gray-800/70">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-gray-800 text-gray-300">
                    {repo.language || 'Code'}
                  </span>
                  {isMe && (
                    <button
                      onClick={() => handleShareRepoToFeed(repo)}
                      className="text-[11px] font-bold text-accent-purple hover:text-white flex items-center gap-1 transition"
                    >
                      <Share2 className="w-3 h-3" /> Akışta Paylaş
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Şifre Değiştirme Kartı */}
      {isMe && (
        <div className="bg-dark-card border border-gray-800 rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-accent-purple" /> Güvenlik & Şifre Değiştir
          </h3>
          {pwdMsg && (
            <div className={`p-2.5 rounded-lg text-xs ${pwdMsg.startsWith('Hata:') ? 'bg-red-500/10 text-red-300' : 'bg-emerald-500/10 text-emerald-300'}`}>
              {pwdMsg}
            </div>
          )}
          <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              type="password"
              value={pwdForm.current_password}
              onChange={(e) => setPwdForm({ ...pwdForm, current_password: e.target.value })}
              placeholder="Mevcut şifreniz"
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-purple"
            />
            <input
              required
              minLength={6}
              type="password"
              value={pwdForm.new_password}
              onChange={(e) => setPwdForm({ ...pwdForm, new_password: e.target.value })}
              placeholder="Yeni şifre (min 6 karakter)"
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-purple"
            />
            <button
              type="submit"
              disabled={pwdLoading}
              className="bg-accent-purple text-white font-bold text-xs py-2.5 px-4 rounded-lg hover:opacity-90 transition disabled:opacity-50"
            >
              {pwdLoading ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
            </button>
          </form>
        </div>
      )}

      {/* Kullanıcının Paylaşımları */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wider">Paylaşılan Projeler ({projects.length})</h3>
        {projects.length === 0 ? (
          <div className="text-center text-gray-500 py-10 border border-dashed border-gray-800 rounded-2xl text-sm">
            Henüz paylaşılmış proje yok.
          </div>
        ) : (
          projects.map((p) => (
            <div key={p.id} className="bg-dark-card border border-gray-800 rounded-xl p-5">
              <div className="flex justify-between items-center mb-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white/5 text-gray-300 uppercase">{p.category}</span>
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-red-400" /> {p.likes_count}
                </span>
              </div>
              <h4 className="font-bold text-white text-base">{p.title}</h4>
              <p className="text-xs text-gray-300 mt-1 line-clamp-3">{p.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ProfileView;
