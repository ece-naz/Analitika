import React, { useState, useEffect } from 'react';
import { Search, Plus, X, Bell, CheckCheck, Home, Database, Users, Calendar, User } from 'lucide-react';
import { apiFetch } from '../api';

const mobileTabs = [
  { id: 'feed', icon: Home, label: 'Akış' },
  { id: 'datasets', icon: Database, label: 'Veri' },
  { id: 'teams', icon: Users, label: 'Takım' },
  { id: 'events', icon: Calendar, label: 'Etkinlik' },
  { id: 'profile', icon: User, label: 'Profil' },
];

const Header = ({ onOpenAddModal, searchQuery, setSearchQuery, activeTab, onSelectTab, onOpenMyProfile }) => {
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  const loadNotifs = async () => {
    try {
      const data = await apiFetch('/notifications');
      setNotifs(data || []);
    } catch {
      // sessiz geç
    }
  };

  useEffect(() => {
    loadNotifs();
    const timer = setInterval(loadNotifs, 15000);
    return () => clearInterval(timer);
  }, []);

  const unreadCount = notifs.filter((n) => !n.is_read).length;

  const handleMarkAllRead = async () => {
    try {
      await apiFetch('/notifications/read-all', { method: 'POST' });
      setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="bg-dark-bg/90 backdrop-blur-md border-b border-gray-800 sticky top-0 z-20">
      <div className="h-20 flex items-center justify-between px-4 md:px-6 gap-3">
        {/* Slogan */}
        <div className="hidden lg:block text-sm text-gray-400 italic whitespace-nowrap">
          "Veriyi Analiz Et, Geleceği Modelle."
        </div>

        {/* Akıllı Arama Çubuğu */}
        <div className="flex-1 max-w-2xl mx-auto">
          <div className="relative flex items-center w-full h-11 rounded-full bg-dark-card border border-gray-700 focus-within:border-accent-blue focus-within:ring-1 focus-within:ring-accent-blue transition-all">
            <Search className="w-4 h-4 text-gray-400 ml-4 hidden sm:block" />
            <input
              type="text"
              value={searchQuery || ''}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== 'feed' && onSelectTab) onSelectTab('feed');
              }}
              className="w-full bg-transparent border-none focus:outline-none text-sm text-white px-4 placeholder-gray-500"
              placeholder="Proje, üniversite, etiket (NLP, LLM, Teknofest) ara..."
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-2 mr-2 text-gray-400 hover:text-white transition"
                title="Aramayı Temizle"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Bildirimler & Paylaş */}
        <div className="flex items-center gap-2 sm:gap-3 relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifs(!showNotifs);
              if (!showNotifs) loadNotifs();
            }}
            className="relative p-2.5 text-gray-300 hover:text-white rounded-full hover:bg-gray-800 transition"
            title="Bildirimler"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-14 w-80 bg-dark-card border border-gray-700 rounded-2xl shadow-2xl overflow-hidden z-30">
              <div className="px-4 py-3 border-b border-gray-800 flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Bildirimler</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-accent-blue hover:underline flex items-center gap-1"
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> Okundu İşaretle
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-800/70">
                {notifs.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-8">Henüz bildiriminiz yok.</p>
                ) : (
                  notifs.map((n) => (
                    <div key={n.id} className={`px-4 py-3 text-xs ${n.is_read ? 'text-gray-400' : 'text-white bg-accent-blue/5'}`}>
                      <p className="leading-relaxed">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <button
            onClick={onOpenAddModal}
            className="flex items-center bg-accent-blue text-dark-bg px-3.5 sm:px-4 py-2 rounded-lg font-bold text-sm hover:bg-[#00B4D8] transition shadow-[0_0_15px_rgba(0,229,255,0.25)] whitespace-nowrap"
          >
            <Plus className="w-4 h-4 mr-1" /> Paylaş
          </button>
        </div>
      </div>

      {/* Mobil Navigasyon */}
      <div className="flex md:hidden border-t border-gray-800 px-2 py-1.5 justify-around">
        {mobileTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => (t.id === 'profile' ? onOpenMyProfile() : onSelectTab(t.id))}
              className={`flex flex-col items-center px-3 py-1 rounded-lg text-[10px] font-medium ${
                active ? 'text-accent-blue bg-blue-500/10' : 'text-gray-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              {t.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};

export default Header;
