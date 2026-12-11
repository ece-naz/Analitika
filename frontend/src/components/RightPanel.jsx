import React, { useState, useEffect } from 'react';
import { TrendingUp, Users, CalendarDays } from 'lucide-react';
import { apiFetch } from '../api';

const RightPanel = ({ onSelectTag, onNavigateTab, refreshKey = 0 }) => {
  const [trends, setTrends] = useState([]);
  const [teams, setTeams] = useState([]);
  const [events, setEvents] = useState([]);

  useEffect(() => {
    const loadPanel = async () => {
      try {
        const [tr, tm, ev] = await Promise.all([
          apiFetch('/trends'),
          apiFetch('/teams'),
          apiFetch('/events'),
        ]);
        setTrends(tr || []);
        setTeams((tm || []).slice(0, 2));
        setEvents((ev || []).slice(0, 4));
      } catch (err) {
        console.error('Sağ panel yükleme hatası:', err);
      }
    };
    loadPanel();
  }, [refreshKey]);

  return (
    <div className="space-y-6">
      {/* Trendler Kısmı */}
      <div className="bg-dark-card border border-gray-800 rounded-xl p-5">
        <div className="flex items-center mb-4">
          <TrendingUp className="w-5 h-5 text-accent-purple mr-2" />
          <h3 className="font-bold text-white text-base">Trend Konular</h3>
        </div>
        <ul className="space-y-2.5">
          {trends.map((topic, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => onSelectTag && onSelectTag(topic.name)}
                className="w-full flex justify-between items-center group text-left"
              >
                <span className="text-gray-300 text-xs font-medium group-hover:text-accent-purple transition truncate pr-2">
                  #{topic.name}
                </span>
                <span className="text-[11px] text-gray-400 bg-gray-800 px-2 py-0.5 rounded-md flex-shrink-0">
                  {topic.posts}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Takım Arayanlar */}
      <div className="bg-dark-card border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <Users className="w-5 h-5 text-accent-blue mr-2" />
            <h3 className="font-bold text-white text-base">Takım Arayanlar</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('teams')}
            className="text-xs text-accent-blue hover:underline"
          >
            Tümü
          </button>
        </div>
        <div className="space-y-3">
          {teams.map((t) => (
            <div key={t.id} className="bg-[#121212] p-3 rounded-lg border border-gray-800">
              <p className="text-xs text-gray-200 mb-1 font-bold">{t.title}</p>
              <p className="text-[11px] text-gray-400 mb-2.5 line-clamp-2">{t.description}</p>
              <button
                type="button"
                onClick={() => onNavigateTab && onNavigateTab('teams')}
                className="text-xs bg-gray-800 hover:bg-gray-700 text-white w-full py-1.5 rounded-lg transition font-medium"
              >
                İlanı İncele & Sohbete Katıl
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Yaklaşan Etkinlikler */}
      <div className="bg-dark-card border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <CalendarDays className="w-5 h-5 text-pink-500 mr-2" />
            <h3 className="font-bold text-white text-base">Yaklaşan Etkinlikler</h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab && onNavigateTab('events')}
            className="text-xs text-pink-400 hover:underline"
          >
            Takvim
          </button>
        </div>
        <div className="space-y-3.5">
          {events.map((event) => {
            const parts = (event.event_date || '').split(' ');
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => onNavigateTab && onNavigateTab('events')}
                className="w-full flex space-x-3 group text-left"
              >
                <div className="flex flex-col items-center justify-center bg-gray-800 rounded-lg w-11 h-11 flex-shrink-0">
                  <span className="text-gray-400 text-[9px] uppercase font-bold">{parts[1] || 'ETK'}</span>
                  <span className="text-white text-sm font-bold leading-none">{parts[0] || event.event_date}</span>
                </div>
                <div className="overflow-hidden">
                  <p className="text-xs font-bold text-gray-200 group-hover:text-pink-400 transition truncate">
                    {event.title}
                  </p>
                  <div className="text-[11px] text-gray-500 mt-0.5 truncate">
                    {event.event_type} • {event.host}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default RightPanel;
