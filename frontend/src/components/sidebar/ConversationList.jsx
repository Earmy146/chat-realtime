import { useState } from 'react';
import { useChat } from '../../hooks';
import ConversationItem from './ConversationItem';
import SearchBar from './SearchBar';
import Loading from '../common/Loading';

const ConversationList = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const { conversations, loading } = useChat();

  // Filter conversations by search query
  const filteredConversations = conversations.filter((conv) => {
    if (!searchQuery) return true;

    const query = searchQuery.toLowerCase();

    if (conv.isGroupChat) {
      return conv.groupName.toLowerCase().includes(query);
    } else {
      return conv.participants.some((p) =>
        p.username.toLowerCase().includes(query)
      );
    }
  });

  return (
    <div className="flex flex-col h-full">
      {/* Search */}
      <div className="p-4 border-b">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search conversations..."
        />
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {loading ? (
          <Loading />
        ) : filteredConversations.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500 text-sm">
              {searchQuery ? 'No conversations found' : 'No conversations yet'}
            </p>
          </div>
        ) : (
          <div>
            {filteredConversations.map((conversation) => (
              <ConversationItem key={conversation._id} conversation={conversation} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ConversationList;