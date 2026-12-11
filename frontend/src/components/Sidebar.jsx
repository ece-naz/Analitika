import React from 'react';
import { Home, Users, Database, Calendar, LogOut, BarChart2, User } from 'lucide-react';

const navItems = [
  { id: 'feed', icon: Home, label: 'Ana Akış' },
  { id: 'datasets', icon: Database, label: 'Eğitim & Veri Havuzu' },
  { id: 'teams', icon: Users, label: 'Kaggle & Takım' },
  { id: 'events', icon: Calendar, label: 'Teknofest & Yarışma' },
  { id: 'profile', icon: User, label: 'Profilim' },
];

const Sidebar = ({ user, onLogout, activeTab, onSelectTab, onOpenMyProfile }) => {
  return (
    <div className="w-64 bg-dark-card border-r border-gray-800 flex flex-col justify-between hidden md:flex">
      <div>
        <button
          type="button"
          onClick={() => onSelectTab('feed')}
          className="h-20 w-full flex items-center px-6 border-b border-gray-800 text-left"
        >
          <BarChart2 className="w-8 h-8 text-accent-blue mr-3" />
          <h1 className="text-xl font-bold bg-gradient-to-r from-accent-blue to-accent-purple bg-clip-text text-transparent">
            Analitika
          </h1>
        </button>

        <nav className="p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => (item.id === 'profile' ? onOpenMyProfile() : onSelectTab(item.id))}
                className={`w-full flex items-center px-4 py-3 rounded-xl transition-colors text-left ${
                  isActive
                    ? 'bg-blue-500/15 text-accent-blue border border-accent-blue/20'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 mr-3" />
                <span className="font-medium text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-gray-800">
        <button
          type="button"
          onClick={onOpenMyProfile}
          className="w-full flex items-center space-x-3 mb-3 p-2 rounded-xl hover:bg-gray-800 cursor-pointer transition text-left"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-accent-purple to-accent-blue flex items-center justify-center text-white font-bold text-lg shadow-inner border border-gray-700 flex-shrink-0">
            {user?.username?.charAt(0).toUpperCase() || 'Ö'}
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-bold text-white truncate">{user?.username}</p>
            <p className="text-xs text-accent-blue font-medium truncate mt-0.5">{user?.university || 'Topluluk Üyesi'}</p>
          </div>
        </button>
        <button
          onClick={onLogout}
          className="flex items-center justify-center w-full px-4 py-2 text-sm text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition"
        >
          <LogOut className="w-4 h-4 mr-2" /> Güvenli Çıkış
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
