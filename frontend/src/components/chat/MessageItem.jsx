import { useState } from 'react';
import { Trash2, MoreVertical } from 'lucide-react';
import { useAuth, useChat } from '../../hooks';
import { formatMessageTime } from '../../utils/formatters';
import Avatar from '../common/Avatar';

const MessageItem = ({ message, showAvatar = true }) => {
  const [showMenu, setShowMenu] = useState(false);
  const { user } = useAuth();
  const { deleteMessage } = useChat();

  const isOwnMessage = message.sender._id === user._id;

  const handleDelete = async () => {
    if (window.confirm('Delete this message?')) {
      await deleteMessage(message._id);
    }
    setShowMenu(false);
  };

  return (
    <div className={`flex gap-2 mb-4 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
      {/* Avatar */}
      {showAvatar && !isOwnMessage && (
        <Avatar src={message.sender.avatar} alt={message.sender.username} size="sm" />
      )}
      {showAvatar && isOwnMessage && <div className="w-8" />}

      {/* Message Content */}
      <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'} max-w-[70%]`}>
        {/* Sender Name (only for group chats and not own messages) */}
        {!isOwnMessage && (
          <span className="text-xs text-gray-500 mb-1 px-2">
            {message.sender.username}
          </span>
        )}

        {/* Message Bubble */}
        <div className="relative group">
          <div
            className={`px-4 py-2 rounded-2xl ${
              isOwnMessage
                ? 'bg-primary-600 text-white rounded-tr-sm'
                : 'bg-gray-200 text-gray-900 rounded-tl-sm'
            }`}
          >
            <p className="break-words">{message.content}</p>
          </div>

          {/* Menu Button */}
          {isOwnMessage && (
            <div className="absolute top-1 -left-8 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <MoreVertical className="w-4 h-4 text-gray-500" />
              </button>

              {/* Delete Menu */}
              {showMenu && (
                <div className="absolute top-8 left-0 bg-white rounded-lg shadow-lg border py-1 z-10">
                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 text-red-600 w-full text-left"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Timestamp */}
        <span className="text-xs text-gray-400 mt-1 px-2">
          {formatMessageTime(message.createdAt)}
        </span>
      </div>
    </div>
  );
};

export default MessageItem;