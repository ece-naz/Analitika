import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MainFeed from './components/MainFeed';
import RightPanel from './components/RightPanel';
import CreatePostModal from './components/CreatePostModal';
import Login from './components/Login';
import DatasetsView from './components/DatasetsView';
import TeamsChatView from './components/TeamsChatView';
import EventsView from './components/EventsView';
import ProfileView from './components/ProfileView';
import { apiFetch, getToken } from './api';

function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [selectedTag, setSelectedTag] = useState('');
  const [activeTab, setActiveTab] = useState('feed'); // feed | datasets | teams | events | profile
  const [profileUserId, setProfileUserId] = useState(null);

  useEffect(() => {
    // OAuth2 callback'ten token ile dönüldüyse yakala
    const urlParams = new URLSearchParams(window.location.search);
    const oauthToken = urlParams.get('oauth_token');
    if (oauthToken) {
      localStorage.setItem('analitika_token', oauthToken);
      window.history.replaceState({}, document.title, window.location.pathname);
      apiFetch('/auth/me')
        .then((freshUser) => {
          setCurrentUser(freshUser);
          localStorage.setItem('analitika_user', JSON.stringify(freshUser));
        })
        .catch(() => localStorage.removeItem('analitika_token'));
      return;
    }

    const savedUser = localStorage.getItem('analitika_user');
    const token = getToken();
    if (savedUser && token) {
      try {
        setCurrentUser(JSON.parse(savedUser));
        // Arka planda oturumu doğrula ve güncel kullanıcı bilgisini al
        apiFetch('/auth/me')
          .then((freshUser) => {
            setCurrentUser(freshUser);
            localStorage.setItem('analitika_user', JSON.stringify(freshUser));
          })
          .catch(() => {
            localStorage.removeItem('analitika_token');
            localStorage.removeItem('analitika_user');
            setCurrentUser(null);
          });
      } catch {
        localStorage.removeItem('analitika_user');
      }
    }
  }, []);

  if (!currentUser) {
    return <Login onLoginSuccess={setCurrentUser} />;
  }

  const handleLogout = () => {
    localStorage.removeItem('analitika_token');
    localStorage.removeItem('analitika_user');
    setCurrentUser(null);
    setActiveTab('feed');
  };

  const handleOpenCreateModal = () => {
    setEditingPost(null);
    setIsModalOpen(true);
  };

  const handleEditPost = (post) => {
    setEditingPost(post);
    setIsModalOpen(true);
  };

  const handleOpenProfile = (userId) => {
    setProfileUserId(userId);
    setActiveTab('profile');
  };

  const handleSelectTag = (tag) => {
    setSelectedTag(tag);
    setActiveTab('feed');
  };

  return (
    <div className="flex h-screen w-full bg-dark-bg text-white font-sans">
      <Sidebar
        user={currentUser}
        onLogout={handleLogout}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenMyProfile={() => handleOpenProfile(currentUser.id)}
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <Header
          onOpenAddModal={handleOpenCreateModal}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenMyProfile={() => handleOpenProfile(currentUser.id)}
        />

        <main className="flex-1 flex overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 md:p-8 scrollbar-hide">
            {activeTab === 'feed' && (
              <MainFeed
                key={refreshKey}
                searchQuery={searchQuery}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                selectedTag={selectedTag}
                onSelectTag={setSelectedTag}
                currentUser={currentUser}
                onEditPost={handleEditPost}
                onOpenProfile={handleOpenProfile}
                onOpenAddModal={handleOpenCreateModal}
              />
            )}

            {activeTab === 'datasets' && <DatasetsView currentUser={currentUser} />}

            {activeTab === 'teams' && <TeamsChatView currentUser={currentUser} />}

            {activeTab === 'events' && <EventsView />}

            {activeTab === 'profile' && (
              <ProfileView
                userId={profileUserId || currentUser.id}
                currentUser={currentUser}
                onUserUpdated={setCurrentUser}
              />
            )}
          </div>

          <div className="w-80 border-l border-gray-800 p-6 hidden xl:block overflow-y-auto bg-dark-bg">
            <RightPanel
              refreshKey={refreshKey}
              onSelectTag={handleSelectTag}
              onNavigateTab={setActiveTab}
            />
          </div>
        </main>
      </div>

      <CreatePostModal
        isOpen={isModalOpen}
        editingPost={editingPost}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPost(null);
        }}
        onPostCreated={() => {
          setRefreshKey((prev) => prev + 1);
          setActiveTab('feed');
        }}
      />
    </div>
  );
}

export default App;
