import { createContext, useContext, useState, useEffect } from 'react';
import { conversationService } from '../services/conversationService';
import { messageService } from '../services/messageService';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const ChatContext = createContext(null);

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
};

export const ChatProvider = ({ children }) => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  
  const { socket, joinConversation, leaveConversation } = useSocket();
  const { user } = useAuth();

  // Load conversations
  const loadConversations = async () => {
    try {
      setLoading(true);
      const response = await conversationService.getConversations();
      setConversations(response.data.conversations);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  };

  // Load messages for selected conversation
  const loadMessages = async (conversationId) => {
    try {
      setLoading(true);
      const response = await messageService.getMessages(conversationId);
      setMessages(response.data.messages);
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  // Select conversation
  const selectConversation = async (conversation) => {
    // Leave previous conversation
    if (selectedConversation) {
      leaveConversation(selectedConversation._id);
    }

    setSelectedConversation(conversation);
    
    if (conversation) {
      // Join new conversation
      joinConversation(conversation._id);
      // Load messages
      await loadMessages(conversation._id);
    } else {
      setMessages([]);
    }
  };

  // Send message
  const sendMessage = async (content, messageType = 'text') => {
    if (!selectedConversation || !content.trim()) return;

    try {
      const response = await messageService.sendMessage(selectedConversation._id, {
        content,
        messageType
      });

      // Add message to local state
      setMessages((prev) => [...prev, response.data.message]);

      // Update conversation's last message
      setConversations((prev) =>
        prev.map((conv) =>
          conv._id === selectedConversation._id
            ? { ...conv, lastMessage: response.data.message, lastMessageAt: new Date() }
            : conv
        )
      );

      return { success: true, data: response.data };
    } catch (error) {
      console.error('Error sending message:', error);
      return { success: false, message: 'Failed to send message' };
    }
  };

  // Create direct conversation
  const createDirectConversation = async (userId) => {
    try {
      const response = await conversationService.createDirectConversation(userId);
      const newConversation = response.data.conversation;

      // Check if conversation already exists in list
      const exists = conversations.find((c) => c._id === newConversation._id);
      if (!exists) {
        setConversations((prev) => [newConversation, ...prev]);
      }

      return { success: true, data: newConversation };
    } catch (error) {
      console.error('Error creating conversation:', error);
      return { success: false, message: 'Failed to create conversation' };
    }
  };

  // Delete message
  const deleteMessage = async (messageId) => {
    try {
      await messageService.deleteMessage(messageId);
      setMessages((prev) => prev.filter((msg) => msg._id !== messageId));
      return { success: true };
    } catch (error) {
      console.error('Error deleting message:', error);
      return { success: false };
    }
  };

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // New message received
    socket.on('new_message', ({ message, conversationId }) => {
      // Add message if conversation is selected
      if (selectedConversation?._id === conversationId) {
        setMessages((prev) => [...prev, message]);
      }

      // Update conversation list
      setConversations((prev) =>
        prev.map((conv) =>
          conv._id === conversationId
            ? { ...conv, lastMessage: message, lastMessageAt: new Date() }
            : conv
        )
      );
    });

    // Message deleted
    socket.on('message_deleted', ({ messageId, conversationId }) => {
      if (selectedConversation?._id === conversationId) {
        setMessages((prev) => prev.filter((msg) => msg._id !== messageId));
      }
    });

    // User typing
    socket.on('user_typing', ({ conversationId, username }) => {
      if (selectedConversation?._id === conversationId) {
        setTypingUsers((prev) => ({ ...prev, [conversationId]: username }));
      }
    });

    // User stop typing
    socket.on('user_stop_typing', ({ conversationId }) => {
      setTypingUsers((prev) => {
        const newState = { ...prev };
        delete newState[conversationId];
        return newState;
      });
    });

    // New group created
    socket.on('new_group_created', ({ conversation }) => {
      setConversations((prev) => [conversation, ...prev]);
    });

    // Added to group
    socket.on('added_to_group', ({ conversation }) => {
      setConversations((prev) => [conversation, ...prev]);
    });

    return () => {
      socket.off('new_message');
      socket.off('message_deleted');
      socket.off('user_typing');
      socket.off('user_stop_typing');
      socket.off('new_group_created');
      socket.off('added_to_group');
    };
  }, [socket, selectedConversation]);

  // Load conversations on mount
  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user]);

  const value = {
    conversations,
    selectedConversation,
    messages,
    loading,
    typingUsers,
    loadConversations,
    selectConversation,
    sendMessage,
    createDirectConversation,
    deleteMessage
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};