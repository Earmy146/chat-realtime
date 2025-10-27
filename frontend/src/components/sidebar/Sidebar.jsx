import { useState } from 'react';
import { MessageCircle, Users, UserPlus, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks';
import { useNavigate } from 'react-router-dom';
import Avatar from '../common/Avatar';
import ConversationList from './ConversationList';

const Sidebar = () => {
  const [activeTab, setActiveTab] = useState('chats');
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to logout?')) {
      await logout();
      navigate('/login');
    }
  };

  const tabs = [
    { id: 'chats', icon: MessageCircle, label: 'Chats' },
    { id: 'friends', icon: Users, label: 'Friends' },
  ];

  return (
    <div className="w-80 bg-white border-r flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Avatar src={user.avatar} alt={user.username} size="md" online />
            <div>
              <h2 className="font-semibold text-gray-900">{user.username}</h2>
              <p className="text-sm text-gray-500">Online</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chats' && <ConversationList />}
        {activeTab === 'friends' && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">Friends list coming soon...</p>
            </div>
          </div>
        )}
      </div>

      {/* Add Friend Button */}
      <div className="p-4 border-t">
        <button
          onClick={() => navigate('/friends')}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <UserPlus className="w-5 h-5" />
          Add Friend
        </button>
      </div>
    </div>
  );
};

export default Sidebar;