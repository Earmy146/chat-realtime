import { useChat, useSocket, useAuth } from '../../hooks';
import Avatar from '../common/Avatar';
import { formatTimeAgo, truncateText } from '../../utils/formatters';

const ConversationItem = ({ conversation }) => {
  const { selectConversation, selectedConversation } = useChat();
  const { isUserOnline } = useSocket();
  const { user } = useAuth();

  const isSelected = selectedConversation?._id === conversation._id;

  // Get conversation display info
  const getConversationInfo = () => {
    if (conversation.isGroupChat) {
      return {
        name: conversation.groupName,
        avatar: conversation.groupAvatar || 'https://via.placeholder.com/150',
        online: false
      };
    } else {
      // Find other participant
      const otherUser = conversation.participants.find((p) => p._id !== user._id);
      return {
        name: otherUser.username,
        avatar: otherUser.avatar,
        online: isUserOnline(otherUser._id)
      };
    }
  };

  const info = getConversationInfo();
  const lastMessage = conversation.lastMessage?.content || 'No messages yet';

  return (
    <div
      onClick={() => selectConversation(conversation)}
      className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
        isSelected
          ? 'bg-primary-50 border-l-4 border-primary-600'
          : 'hover:bg-gray-50'
      }`}
    >
      <Avatar src={info.avatar} alt={info.name} size="md" online={info.online} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold text-gray-900 truncate">{info.name}</h3>
          {conversation.lastMessageAt && (
            <span className="text-xs text-gray-500">
              {formatTimeAgo(conversation.lastMessageAt)}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-600 truncate">
          {truncateText(lastMessage, 40)}
        </p>
      </div>
    </div>
  );
};

export default ConversationItem;