import { Phone, Video, MoreVertical } from 'lucide-react';
import { useChat, useSocket, useAuth } from '../../hooks';
import Avatar from '../common/Avatar';
import MessageList from './MessageList';
import MessageInput from './MessageInput';

const ChatBox = () => {
  const { selectedConversation } = useChat();
  const { isUserOnline } = useSocket();
  const { user } = useAuth();

  if (!selectedConversation) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h3 className="text-xl font-semibold text-gray-700 mb-2">
            Welcome to Chat App
          </h3>
          <p className="text-gray-500">Select a conversation to start messaging</p>
        </div>
      </div>
    );
  }

  // Get chat name and avatar
  const getChatInfo = () => {
    if (selectedConversation.isGroupChat) {
      return {
        name: selectedConversation.groupName,
        avatar: selectedConversation.groupAvatar || 'https://via.placeholder.com/150',
        online: false,
        subtitle: `${selectedConversation.participants.length} members`
      };
    } else {
      // Find other participant
      const otherUser = selectedConversation.participants.find(
        (p) => p._id !== user._id
      );
      return {
        name: otherUser.username,
        avatar: otherUser.avatar,
        online: isUserOnline(otherUser._id),
        subtitle: isUserOnline(otherUser._id) ? 'Online' : 'Offline'
      };
    }
  };

  const chatInfo = getChatInfo();

  return (
    <div className="flex-1 flex flex-col h-screen">
      {/* Header */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar
            src={chatInfo.avatar}
            alt={chatInfo.name}
            size="md"
            online={chatInfo.online}
          />
          <div>
            <h2 className="font-semibold text-gray-900">{chatInfo.name}</h2>
            <p className="text-sm text-gray-500">{chatInfo.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Phone className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <Video className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <MessageList />

      {/* Input */}
      <MessageInput />
    </div>
  );
};

export default ChatBox;