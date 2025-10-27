import api from './api';

export const conversationService = {
  // Get all conversations
  getConversations: async () => {
    const response = await api.get('/conversations');
    return response.data;
  },

  // Get conversation by ID
  getConversationById: async (conversationId) => {
    const response = await api.get(`/conversations/${conversationId}`);
    return response.data;
  },

  // Create direct conversation
  createDirectConversation: async (userId) => {
    const response = await api.post(`/conversations/direct/${userId}`);
    return response.data;
  },

  // Create group conversation
  createGroupConversation: async (groupData) => {
    const response = await api.post('/conversations/group', groupData);
    return response.data;
  },

  // Update group
  updateGroup: async (conversationId, groupData) => {
    const response = await api.put(`/conversations/group/${conversationId}`, groupData);
    return response.data;
  },

  // Add participant
  addParticipant: async (conversationId, userId) => {
    const response = await api.put(`/conversations/group/${conversationId}/add`, { userId });
    return response.data;
  },

  // Remove participant
  removeParticipant: async (conversationId, userId) => {
    const response = await api.put(`/conversations/group/${conversationId}/remove`, { userId });
    return response.data;
  },

  // Leave group
  leaveGroup: async (conversationId) => {
    const response = await api.put(`/conversations/group/${conversationId}/leave`);
    return response.data;
  }
};