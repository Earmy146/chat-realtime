import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus, Check, X, MessageCircle, Trash2 } from 'lucide-react';
import { userService } from '../services/userService';
import { friendService } from '../services/friendService';
import { conversationService } from '../services/conversationService';
import { useAuth, useSocket } from '../hooks';
import Avatar from '../components/common/Avatar';
import Button from '../components/common/Button';
import SearchBar from '../components/sidebar/SearchBar';
import Loading from '../components/common/Loading';

const FriendsPage = () => {
  const [activeTab, setActiveTab] = useState('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [friends, setFriends] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();
  const { isUserOnline, socket } = useSocket();

  // Load friends
  const loadFriends = async () => {
    try {
      setLoading(true);
      const response = await userService.getFriends();
      setFriends(response.data.friends);
    } catch (error) {
      console.error('Error loading friends:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load friend requests
  const loadFriendRequests = async () => {
    try {
      setLoading(true);
      const response = await friendService.getFriendRequests();
      setFriendRequests(response.data.requests);
    } catch (error) {
      console.error('Error loading friend requests:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load sent requests
  const loadSentRequests = async () => {
    try {
      setLoading(true);
      const response = await friendService.getSentRequests();
      setSentRequests(response.data.requests);
    } catch (error) {
      console.error('Error loading sent requests:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load suggestions - THÊM MỚI
  const loadSuggestions = async () => {
    try {
      setLoading(true);
      const response = await userService.getSuggestedFriends(20);
      setSuggestions(response.data.suggestions);
    } catch (error) {
      console.error('Error loading suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  // Search users
  const handleSearch = async (query) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setSearchLoading(true);
      const response = await userService.searchUsers(query);
      setSearchResults(response.data.users);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  // Send friend request
  const handleSendRequest = async (userId) => {
    try {
      await friendService.sendFriendRequest(userId);
      alert('Friend request sent!');
      // Remove from search results and suggestions
      setSearchResults(searchResults.filter(u => u._id !== userId));
      setSuggestions(suggestions.filter(u => u._id !== userId));
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to send friend request');
    }
  };

  // Accept friend request
  const handleAcceptRequest = async (requestId) => {
    try {
      await friendService.acceptFriendRequest(requestId);
      setFriendRequests(friendRequests.filter(r => r._id !== requestId));
      loadFriends();
      alert('Friend request accepted!');
    } catch (error) {
      alert('Failed to accept friend request');
    }
  };

  // Reject friend request
  const handleRejectRequest = async (requestId) => {
    try {
      await friendService.rejectFriendRequest(requestId);
      setFriendRequests(friendRequests.filter(r => r._id !== requestId));
      alert('Friend request rejected');
    } catch (error) {
      alert('Failed to reject friend request');
    }
  };

  // Remove friend
  const handleRemoveFriend = async (userId, username) => {
    if (window.confirm(`Remove ${username} from friends?`)) {
      try {
        await friendService.removeFriend(userId);
        setFriends(friends.filter(f => f._id !== userId));
        alert('Friend removed');
      } catch (error) {
        alert('Failed to remove friend');
      }
    }
  };

  // Start chat with friend
  const handleStartChat = async (userId) => {
    try {
      const response = await conversationService.createDirectConversation(userId);
      navigate('/');
    } catch (error) {
      alert('Failed to create conversation');
    }
  };

  // Listen for friend request events
  useEffect(() => {
    if (socket) {
      socket.on('friend_request_received', () => {
        loadFriendRequests();
      });

      socket.on('friend_request_accepted', () => {
        loadFriends();
      });

      return () => {
        socket.off('friend_request_received');
        socket.off('friend_request_accepted');
      };
    }
  }, [socket]);

  // Load data based on active tab
  useEffect(() => {
    if (activeTab === 'friends') {
      loadFriends();
    } else if (activeTab === 'requests') {
      loadFriendRequests();
    } else if (activeTab === 'sent') {
      loadSentRequests();
    } else if (activeTab === 'add') {
      loadSuggestions();
    }
  }, [activeTab]);

  const tabs = [
    { id: 'friends', label: 'Friends', count: friends.length },
    { id: 'requests', label: 'Requests', count: friendRequests.length },
    { id: 'sent', label: 'Sent', count: sentRequests.length },
    { id: 'add', label: 'Add Friend' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => navigate('/')}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold">Friends</h1>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-white bg-opacity-30 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Add Friend Tab */}
        {activeTab === 'add' && (
          <div>
            {/* Search Bar */}
            <div className="mb-6">
              <SearchBar
                value={searchQuery}
                onChange={handleSearch}
                placeholder="Search users by username or email..."
              />

              {/* Search Results */}
              {searchQuery && (
                <div className="mt-4">
                  <h3 className="font-semibold text-gray-700 mb-3">Search Results</h3>
                  {searchLoading ? (
                    <Loading />
                  ) : searchResults.length > 0 ? (
                    <div className="space-y-2">
                      {searchResults.map((foundUser) => (
                        <div key={foundUser._id} className="card flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar src={foundUser.avatar} alt={foundUser.username} size="md" />
                            <div>
                              <h3 className="font-semibold">{foundUser.username}</h3>
                              <p className="text-sm text-gray-500">{foundUser.email}</p>
                            </div>
                          </div>
                          <Button
                            onClick={() => handleSendRequest(foundUser._id)}
                            size="sm"
                          >
                            <UserPlus className="w-4 h-4" />
                            Add Friend
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-4">No users found</p>
                  )}
                </div>
              )}
            </div>

            {/* Suggestions */}
            {!searchQuery && (
              <div>
                <h3 className="font-semibold text-gray-700 mb-3">Suggested Friends</h3>
                {loading ? (
                  <Loading />
                ) : suggestions.length > 0 ? (
                  <div className="space-y-2">
                    {suggestions.map((suggestion) => (
                      <div key={suggestion._id} className="card flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Avatar src={suggestion.avatar} alt={suggestion.username} size="md" />
                          <div>
                            <h3 className="font-semibold">{suggestion.username}</h3>
                            <p className="text-sm text-gray-500">{suggestion.email}</p>
                            {suggestion.bio && (
                              <p className="text-xs text-gray-400 mt-1">{suggestion.bio}</p>
                            )}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleSendRequest(suggestion._id)}
                          size="sm"
                        >
                          <UserPlus className="w-4 h-4" />
                          Add
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-8">No suggestions available</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Friends Tab */}
        {activeTab === 'friends' && (
          <div>
            {loading ? (
              <Loading />
            ) : friends.length > 0 ? (
              <div className="space-y-2">
                {friends.map((friend) => (
                  <div key={friend._id} className="card flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={friend.avatar}
                        alt={friend.username}
                        size="md"
                        online={isUserOnline(friend._id)}
                      />
                      <div>
                        <h3 className="font-semibold">{friend.username}</h3>
                        <p className="text-sm text-gray-500">
                          {isUserOnline(friend._id) ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleStartChat(friend._id)}
                        size="sm"
                        variant="secondary"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                      <Button
                        onClick={() => handleRemoveFriend(friend._id, friend.username)}
                        size="sm"
                        variant="danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 mt-8">No friends yet</p>
            )}
          </div>
        )}

        {/* Requests Tab */}
        {activeTab === 'requests' && (
          <div>
            {loading ? (
              <Loading />
            ) : friendRequests.length > 0 ? (
              <div className="space-y-2">
                {friendRequests.map((request) => (
                  <div key={request._id} className="card flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar src={request.sender.avatar} alt={request.sender.username} size="md" />
                      <div>
                        <h3 className="font-semibold">{request.sender.username}</h3>
                        <p className="text-sm text-gray-500">{request.sender.email}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleAcceptRequest(request._id)}
                        size="sm"
                      >
                        <Check className="w-4 h-4" />
                        Accept
                      </Button>
                      <Button
                        onClick={() => handleRejectRequest(request._id)}
                        size="sm"
                        variant="secondary"
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 mt-8">No pending requests</p>
            )}
          </div>
        )}

        {/* Sent Requests Tab */}
        {activeTab === 'sent' && (
          <div>
            {loading ? (
              <Loading />
            ) : sentRequests.length > 0 ? (
              <div className="space-y-2">
                {sentRequests.map((request) => (
                  <div key={request._id} className="card flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar src={request.receiver.avatar} alt={request.receiver.username} size="md" />
                      <div>
                        <h3 className="font-semibold">{request.receiver.username}</h3>
                        <p className="text-sm text-gray-500">Pending...</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 mt-8">No sent requests</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FriendsPage;