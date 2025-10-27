import api from './api';

export const userService = {
  // Search users
  searchUsers: async (keyword) => {
    const response = await api.get(`/users?search=${keyword}`);
    return response.data;
  },

  // Get user by ID
  getUserById: async (userId) => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  // Update profile
  updateProfile: async (profileData) => {
    const response = await api.put('/users/profile', profileData);
    return response.data;
  },

  // Get friends
  getFriends: async () => {
    const response = await api.get('/users/friends');
    return response.data;
  },

  // Get suggested friends - THÊM MỚI
  getSuggestedFriends: async (limit = 10) => {
    const response = await api.get(`/users/suggestions?limit=${limit}`);
    return response.data;
  }
};