import api from './api';

export const messageService = {
  // Get messages
  getMessages: async (conversationId, page = 1, limit = 50) => {
    const response = await api.get(`/messages/${conversationId}?page=${page}&limit=${limit}`);
    return response.data;
  },

  // Send message
  sendMessage: async (conversationId, messageData) => {
    const response = await api.post(`/messages/${conversationId}`, messageData);
    return response.data;
  },

  // Mark as read
  markAsRead: async (messageId) => {
    const response = await api.put(`/messages/${messageId}/read`);
    return response.data;
  },

  // Delete message
  deleteMessage: async (messageId) => {
    const response = await api.delete(`/messages/${messageId}`);
    return response.data;
  }
};