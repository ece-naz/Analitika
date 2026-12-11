import React, { useState, useEffect } from 'react';
import { CalendarDays, ExternalLink, Plus, X, MapPin } from 'lucide-react';
import { apiFetch } from '../api';

const EventsView = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventType, setEventType] = useState('Yarışma');
  const [host, setHost] = useState('');
  const [description, setDescription] = useState('');
  const [link, setLink] = useState('');

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/events');
      setEvents(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          event_date: eventDate,
          event_type: eventType,
          host: host || 'Online',
          description,
          link,
        }),
      });
      setTitle('');
      setEventDate('');
      setHost('');
      setDescription('');
      setLink('');
      setShowForm(false);
      loadEvents();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-pink-900/30 to-purple-900/30 border border-pink-500/20 rounded-2xl p-6">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-pink-400" /> Teknofest, Yarışma & Etkinlik Takvimi
          </h2>
          <p className="text-sm text-gray-300 mt-1">
            Yaklaşan hackathon, zirve, veri bilimi yarışmaları ve son başvuru tarihlerini takip edin.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-pink-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl hover:bg-pink-600 transition flex items-center gap-1.5 whitespace-nowrap"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? 'Kapat' : 'Etkinlik Ekle'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-dark-card border border-gray-700 rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Etkinlik / Yarışma Adı"
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-pink-400"
            />
            <input
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              placeholder="Tarih (Örn: 25 Kas)"
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-pink-400"
            />
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-pink-400"
            >
              <option value="Yarışma">Yarışma</option>
              <option value="Hackathon">Hackathon</option>
              <option value="Zirve">Zirve</option>
              <option value="Konferans">Konferans</option>
              <option value="Deadline">Deadline</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="Konum / Platform (Örn: İstanbul veya Online)"
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-pink-400"
            />
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Web Sitesi / Başvuru Linki"
              className="bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-pink-400"
            />
          </div>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Etkinlik hakkında kısa bilgi..."
            className="w-full bg-[#121212] border border-gray-700 rounded-lg p-2.5 text-sm text-white outline-none focus:border-pink-400 h-20 resize-none"
          />
          <button type="submit" className="bg-pink-500 text-white font-bold text-xs px-5 py-2.5 rounded-lg hover:bg-pink-600 transition">
            Takvime Ekle
          </button>
        </form>
      )}

      {loading ? (
        <p className="text-center text-gray-400 py-12">Yükleniyor...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const parts = (ev.event_date || '').split(' ');
            return (
              <div key={ev.id} className="bg-dark-card border border-gray-800 rounded-2xl p-5 flex gap-4 hover:border-pink-500/40 transition">
                <div className="flex flex-col items-center justify-center bg-gray-800/90 rounded-xl w-16 h-16 flex-shrink-0 border border-gray-700">
                  <span className="text-pink-400 text-[10px] uppercase font-bold">{parts[1] || 'ETK'}</span>
                  <span className="text-white text-xl font-extrabold leading-none mt-0.5">{parts[0] || ev.event_date}</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-pink-500/15 text-pink-400 uppercase">
                      {ev.event_type}
                    </span>
                    <span className="text-[11px] text-gray-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {ev.host}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-2">{ev.title}</h3>
                  {ev.description && <p className="text-xs text-gray-300 mt-1 leading-relaxed">{ev.description}</p>}
                  {ev.link && (
                    <a
                      href={ev.link.startsWith('http') ? ev.link : `https://${ev.link}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-accent-blue hover:underline mt-3"
                    >
                      Detaylara Git <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventsView;
