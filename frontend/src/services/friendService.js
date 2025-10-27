import api from './api';

export const friendService = {
  // Send friend request
  sendFriendRequest: async (userId) => {
    const response = await api.post(`/friends/request/${userId}`);
    return response.data;
  },

  // Get friend requests
  getFriendRequests: async () => {
    const response = await api.get('/friends/requests');
    return response.data;
  },

  // Get sent requests
  getSentRequests: async () => {
    const response = await api.get('/friends/requests/sent');
    return response.data;
  },

  // Accept friend request
  acceptFriendRequest: async (requestId) => {
    const response = await api.put(`/friends/accept/${requestId}`);
    return response.data;
  },

  // Reject friend request
  rejectFriendRequest: async (requestId) => {
    const response = await api.put(`/friends/reject/${requestId}`);
    return response.data;
  },

  // Remove friend
  removeFriend: async (userId) => {
    const response = await api.delete(`/friends/${userId}`);
    return response.data;
  }
};