import axios from 'axios';

// Base API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    // Handle 401 Unauthorized errors
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  setAuthToken: (token) => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  },

  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (profileData) => api.put('/auth/profile', profileData),
  changePassword: (passwordData) => api.put('/auth/password', passwordData),
  updateStatus: (status) => api.put('/auth/status', { status }),
  searchUsers: (query, limit = 20, offset = 0) => 
    api.get('/auth/search', { params: { q: query, limit, offset } }),
  getOnlineUsers: () => api.get('/auth/online'),
};

// Rooms API
export const roomsAPI = {
  getAllRooms: (limit = 20, offset = 0) => 
    api.get('/rooms', { params: { limit, offset } }),
  getRoom: (id) => api.get(`/rooms/${id}`),
  createRoom: (roomData) => api.post('/rooms', roomData),
  updateRoom: (id, roomData) => api.put(`/rooms/${id}`, roomData),
  deleteRoom: (id) => api.delete(`/rooms/${id}`),
  joinRoom: (id) => api.post(`/rooms/${id}/join`),
  leaveRoom: (id) => api.post(`/rooms/${id}/leave`),
  getRoomMembers: (id) => api.get(`/rooms/${id}/members`),
  removeMember: (roomId, userId) => api.delete(`/rooms/${roomId}/members/${userId}`),
  updateMemberRole: (roomId, userId, role) => 
    api.put(`/rooms/${roomId}/members/${userId}/role`, { role }),
  searchRooms: (query, limit = 20, offset = 0) => 
    api.get('/rooms/search', { params: { q: query, limit, offset } }),
  getUserRooms: (limit = 20, offset = 0) => 
    api.get('/rooms/my', { params: { limit, offset } }),
};

// Messages API
export const messagesAPI = {
  sendMessage: (messageData) => api.post('/messages', messageData),
  getMessage: (id) => api.get(`/messages/${id}`),
  editMessage: (id, content) => api.put(`/messages/${id}`, { content }),
  deleteMessage: (id) => api.delete(`/messages/${id}`),
  getRoomMessages: (roomId, limit = 50, offset = 0, before = null) => 
    api.get(`/messages/room/${roomId}`, { params: { limit, offset, before } }),
  getConversationMessages: (conversationId, limit = 50, offset = 0, before = null) => 
    api.get(`/messages/conversation/${conversationId}`, { params: { limit, offset, before } }),
  getMessageReplies: (messageId, limit = 20, offset = 0) => 
    api.get(`/messages/${messageId}/replies`, { params: { limit, offset } }),
  searchMessages: (query, roomId = null, conversationId = null, limit = 20, offset = 0) => 
    api.get('/messages/search', { params: { q: query, roomId, conversationId, limit, offset } }),
  getUnreadMentions: (limit = 20) => api.get('/messages/mentions/unread', { params: { limit } }),
  markMentionRead: (messageId) => api.put(`/messages/mentions/${messageId}/read`),
};

// Conversations API (will be extended as needed)
export const conversationsAPI = {
  // This will be implemented when we add private conversations
  getConversations: () => api.get('/conversations'),
  createConversation: (userId) => api.post('/conversations', { userId }),
  getConversation: (id) => api.get(`/conversations/${id}`),
};

// Utility function to handle API errors
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      message: error.response.data.message || 'Server error',
      status: error.response.status,
      errors: error.response.data.errors || null,
    };
  } else if (error.request) {
    // Request was made but no response received
    return {
      message: 'Network error - please check your connection',
      status: null,
      errors: null,
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      status: null,
      errors: null,
    };
  }
};

export default api;
