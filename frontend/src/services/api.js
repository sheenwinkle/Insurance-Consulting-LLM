import axios from 'axios';
import { getToken } from './auth';

const API_BASE_URL = '/api';

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL
});

// Request interceptor - automatically add token
apiClient.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to login page
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Send chat message
export const sendChatMessage = async (message, sessionId) => {
  const response = await apiClient.post('/chat', { message, sessionId });
  return response.data;
};

// ========== Cost Calculation Chat API ==========
// Send cost calculation chat message
export const sendCostChatMessage = async (message, sessionId) => {
  const response = await apiClient.post('/cost-chat', { message, sessionId });
  return response.data;
};

// Get cost calculation conversation history
export const getCostChatHistory = async (sessionId) => {
  const response = await apiClient.get(`/cost-chat/history/${sessionId}`);
  return response.data;
};

// Get cost calculation session list
export const getCostChatSessions = async () => {
  const response = await apiClient.get('/cost-chat/sessions');
  return response.data;
};

// Send insurance summary message
export const sendSummaryMessage = async (message, sessionId) => {
  const response = await apiClient.post('/summary', { message, sessionId });
  return response.data;
};

// Get conversation history
export const getChatHistory = async (sessionId) => {
  const response = await apiClient.get(`/chat/history/${sessionId}`);
  return response.data;
};

// Get all session list
export const getChatSessions = async () => {
  const response = await apiClient.get('/chat/sessions');
  return response.data;
};

// Get insurance products list
export const getInsuranceProducts = async (filters = {}) => {
  const response = await apiClient.get('/insurance/products', { params: filters });
  return response.data;
};

// Get single insurance product details
export const getInsuranceProduct = async (id) => {
  const response = await apiClient.get(`/insurance/products/${id}`);
  return response.data;
};

// Get recommendation history
export const getRecommendations = async (sessionId = null) => {
  const params = sessionId ? { sessionId } : {};
  const response = await apiClient.get('/insurance/recommendations', { params });
  return response.data;
};

// Get recommendation statistics
export const getRecommendationStats = async () => {
  const response = await apiClient.get('/insurance/recommendations/stats');
  return response.data;
};

// ========== User Profile API ==========

// Get user profile
export const getUserProfile = async () => {
  const response = await apiClient.get('/profile');
  return response.data;
};

// Update user profile
export const updateUserProfile = async (profileData) => {
  const response = await apiClient.post('/profile', profileData);
  return response.data;
};

export const uploadAvatar = async (formData) => {
  const response = await apiClient.post('/profile/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  });
  return response.data;
};

// Quick recommend (based on user profile)
export const quickRecommend = async () => {
  const response = await apiClient.post('/profile/quick-recommend');
  return response.data;
};

// Get recommendation session history
export const getRecommendationSessions = async () => {
  const response = await apiClient.get('/profile/sessions');
  return response.data;
};

// Get recommendation details for specific session
export const getSessionRecommendations = async (sessionId) => {
  const response = await apiClient.get(`/profile/sessions/${sessionId}`);
  return response.data;
};

// Get best recommendations
export const getBestRecommendations = async (limit = 3) => {
  const response = await apiClient.get(`/profile/best-recommendations?limit=${limit}`);
  return response.data;
};

// Get recommendation analytics data
export const getRecommendationAnalytics = async () => {
  const response = await apiClient.get('/profile/analytics');
  return response.data;
};

// Compare insurance products
export const compareProducts = async (productIds) => {
  const response = await apiClient.post('/insurance/compare', { productIds });
  return response.data;
};

// Get insurance products list
export const listProducts = async (params = {}) => {
  const response = await apiClient.get('/insurance/products', { params });
  return response.data;
};

// Auto-seed insurance data if empty (or force reseed)
export const seedInsuranceData = async (force = false) => {
  const response = await apiClient.post(`/insurance/seed${force ? '?force=1' : ''}`, { force });
  return response.data;
};

// Comparison chat (Comparison Agent)
export const sendCompareMessage = async (message, sessionId) => {
  const response = await apiClient.post('/compare-chat', { message, sessionId });
  return response.data;
};

export default apiClient;
