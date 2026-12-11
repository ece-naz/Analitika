import React, { useState, useEffect, useRef } from 'react';
import { Users, MessageSquare, Send, Plus, Trash2, Hash, X, UserPlus, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api';

const TeamsChatView = ({ currentUser }) => {
  const [teams, setTeams] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeGroup, setActiveGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  const [showTeamForm, setShowTeamForm] = useState(false);
  const [teamTitle, setTeamTitle] = useState('');
  const [teamComp, setTeamComp] = useState('Kaggle');
  const [teamRoles, setTeamRoles] = useState('');
  const [teamDesc, setTeamDesc] = useState('');

  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [applyingTeamId, setApplyingTeamId] = useState(null);
  const [applyMsg, setApplyMsg] = useState('');

  const handleApplyTeam = async (e, teamId) => {
    e.preventDefault();
    try {
      await apiFetch(`/teams/${teamId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: applyMsg.trim() }),
      });
      setApplyingTeamId(null);
      setApplyMsg('');
      loadTeamsAndGroups();
    } catch (err) {
      alert(err.message);
    }
  };

  const messagesEndRef = useRef(null);

  const loadTeamsAndGroups = async () => {
    try {
      const [tData, gData] = await Promise.all([apiFetch('/teams'), apiFetch('/groups')]);
      setTeams(tData || []);
      setGroups(gData || []);
      if (gData?.length > 0 && !activeGroup) {
        setActiveGroup(gData[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadMessages = async (groupId) => {
    if (!groupId) return;
    try {
      const data = await apiFetch(`/groups/${groupId}/messages`);
      setMessages(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadTeamsAndGroups();
  }, []);

  useEffect(() => {
    if (!activeGroup) return;
    loadMessages(activeGroup.id);
    const interval = setInterval(() => loadMessages(activeGroup.id), 5000);
    return () => clearInterval(interval);
  }, [activeGroup?.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: teamTitle,
          competition: teamComp,
          needed_roles: teamRoles,
          description: teamDesc,
        }),
      });
      setTeamTitle('');
      setTeamRoles('');
      setTeamDesc('');
      setShowTeamForm(false);
      loadTeamsAndGroups();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteTeam = async (id) => {
    if (!window.confirm('Bu takım ilanını silmek istediğinize emin misiniz?')) return;
    try {
      await apiFetch(`/teams/${id}`, { method: 'DELETE' });
      setTeams((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    try {
      const created = await apiFetch('/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: groupName, description: groupDesc }),
      });
      setGroupName('');
      setGroupDesc('');
      setShowGroupForm(false);
      setGroups((prev) => [...prev, created]);
      setActiveGroup(created);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!activeGroup || !newMessage.trim()) return;
    try {
      const msg = await apiFetch(`/groups/${activeGroup.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newMessage.trim() }),
      });
      setMessages((prev) => [...prev, msg]);
      setNewMessage('');
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {/* Üst Bölüm: Takım Arayanlar */}
      <div className="bg-dark-card border border-gray-800 rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-accent-blue" /> Kaggle & Proje Takım İlanları
            </h2>
            <p className="text-xs text-gray-400 mt-1">Yarışmalar veya araştırma projeleri için ekip arkadaşı bulun.</p>
          </div>
          <button
            onClick={() => setShowTeamForm(!showTeamForm)}
            className="bg-accent-blue text-dark-bg font-bold text-xs px-4 py-2 rounded-lg hover:bg-[#00B4D8] transition flex items-center gap-1.5 self-start sm:self-auto"
          >
            {showTeamForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showTeamForm ? 'Kapat' : 'Takım İlanı Aç'}
          </button>
        </div>

        {showTeamForm && (
          <form onSubmit={handleCreateTeam} className="mb-6 bg-[#121212] border border-gray-700 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                required
                value={teamTitle}
                onChange={(e) => setTeamTitle(e.target.value)}
                placeholder="İlan Başlığı (Örn: NLP Yarışması)"
                className="bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
              <input
                value={teamComp}
                onChange={(e) => setTeamComp(e.target.value)}
                placeholder="Yarışma / Platform (Kaggle, Teknofest)"
                className="bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
              <input
                value={teamRoles}
                onChange={(e) => setTeamRoles(e.target.value)}
                placeholder="Aranan Roller (PyTorch, Frontend)"
                className="bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue"
              />
            </div>
            <textarea
              required
              value={teamDesc}
              onChange={(e) => setTeamDesc(e.target.value)}
              placeholder="Proje hakkında detaylar ve beklentiler..."
              className="w-full bg-dark-card border border-gray-700 rounded-lg p-2.5 text-xs text-white outline-none focus:border-accent-blue h-16 resize-none"
            />
            <button type="submit" className="bg-accent-purple text-white font-bold text-xs px-5 py-2 rounded-lg hover:opacity-90 transition">
              İlanı Yayınla
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teams.map((t) => (
            <div key={t.id} className="bg-[#121212] border border-gray-800 rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-accent-blue/15 text-accent-blue">
                    {t.competition}
                  </span>
                  {currentUser && t.user_id === currentUser.id && (
                    <button onClick={() => handleDeleteTeam(t.id)} className="text-gray-500 hover:text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <h3 className="font-bold text-white text-sm mt-2">{t.title}</h3>
                <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">{t.description}</p>
                {t.needed_roles && (
                  <p className="text-[11px] text-accent-purple mt-2 font-medium">Aranan: {t.needed_roles}</p>
                )}
              </div>
              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-gray-800/80 text-[11px] text-gray-400 gap-2">
                <span>
                  {t.owner?.username} • {t.applications_count || 0} başvuru
                </span>
                {currentUser && t.user_id !== currentUser.id && (
                  t.applied_by_me ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Başvuruldu
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setApplyingTeamId(applyingTeamId === t.id ? null : t.id)}
                      className="text-accent-blue hover:underline font-bold flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" /> Başvur
                    </button>
                  )
                )}
              </div>
              {applyingTeamId === t.id && (
                <form onSubmit={(e) => handleApplyTeam(e, t.id)} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={applyMsg}
                    onChange={(e) => setApplyMsg(e.target.value)}
                    placeholder="Kısa notunuz (uzmanlık alanınız)..."
                    className="flex-1 bg-dark-card border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-accent-blue"
                  />
                  <button type="submit" className="bg-accent-blue text-dark-bg font-bold text-xs px-3 py-1.5 rounded-lg">
                    Gönder
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Alt Bölüm: Topluluk & Çalışma Grupları Sohbeti */}
      <div className="bg-dark-card border border-gray-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[420px]">
        {/* Sol: Kanallar */}
        <div className="border-b md:border-b-0 md:border-r border-gray-800 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-accent-purple" /> Sohbet Kanalları
            </h3>
            <button
              onClick={() => setShowGroupForm(!showGroupForm)}
              className="text-xs text-accent-blue hover:underline flex items-center"
            >
              <Plus className="w-3.5 h-3.5 mr-0.5" /> Yeni
            </button>
          </div>

          {showGroupForm && (
            <form onSubmit={handleCreateGroup} className="mb-3 bg-[#121212] p-2.5 rounded-lg border border-gray-700 space-y-2">
              <input
                required
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Kanal adı"
                className="w-full bg-dark-card border border-gray-700 rounded p-1.5 text-xs text-white outline-none"
              />
              <input
                value={groupDesc}
                onChange={(e) => setGroupDesc(e.target.value)}
                placeholder="Kısa açıklama"
                className="w-full bg-dark-card border border-gray-700 rounded p-1.5 text-xs text-white outline-none"
              />
              <button type="submit" className="w-full bg-accent-blue text-dark-bg font-bold text-xs py-1.5 rounded">
                Oluştur
              </button>
            </form>
          )}

          <div className="space-y-1.5 flex-1 overflow-y-auto">
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => setActiveGroup(g)}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition flex items-start gap-2 ${
                  activeGroup?.id === g.id
                    ? 'bg-accent-blue/15 text-accent-blue border border-accent-blue/30'
                    : 'text-gray-300 hover:bg-gray-800/70'
                }`}
              >
                <Hash className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div className="overflow-hidden">
                  <p className="text-xs font-bold truncate">{g.name}</p>
                  {g.description && <p className="text-[10px] text-gray-400 truncate">{g.description}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Sağ: Mesaj Akışı */}
        <div className="md:col-span-2 flex flex-col h-[420px]">
          <div className="px-5 py-3.5 border-b border-gray-800 bg-[#121212]/60">
            <h4 className="text-sm font-bold text-white">#{activeGroup?.name || 'Kanal seçin'}</h4>
            {activeGroup?.description && <p className="text-[11px] text-gray-400">{activeGroup.description}</p>}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <p className="text-xs text-gray-500 text-center mt-16">Bu kanalda henüz mesaj yok. İlk mesajı gönderin!</p>
            ) : (
              messages.map((m) => {
                const isMe = currentUser && m.sender_id === currentUser.id;
                return (
                  <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <span className="text-[10px] text-gray-500 mb-0.5 px-1">
                      {m.sender?.username || 'Üye'}
                    </span>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        isMe
                          ? 'bg-accent-blue text-dark-bg font-medium rounded-br-sm'
                          : 'bg-[#121212] border border-gray-800 text-gray-200 rounded-bl-sm'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-800 flex gap-2 bg-[#121212]/40">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Kanala mesaj yaz..."
              className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-accent-blue outline-none"
            />
            <button
              type="submit"
              className="bg-accent-blue text-dark-bg px-4 py-2 rounded-xl font-bold text-xs hover:bg-[#00B4D8] transition flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" /> Gönder
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TeamsChatView;
