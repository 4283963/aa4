import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const teaApi = {
  getTeaBricks: (params = {}) => apiClient.get('/api/tea-bricks', { params }),

  getTeaBrick: (id) => apiClient.get(`/api/tea-bricks/${id}`),

  createTeaBrick: (data) => apiClient.post('/api/tea-bricks', data),

  updateTeaBrick: (id, data) => apiClient.put(`/api/tea-bricks/${id}`, data),

  deleteTeaBrick: (id) => apiClient.delete(`/api/tea-bricks/${id}`),

  getBrickImages: (brickId) =>
    apiClient.get(`/api/tea-bricks/${brickId}/images`),

  getBatches: () => apiClient.get('/api/batches'),

  getBatchStats: (batchNumber) =>
    apiClient.get(`/api/batches/${batchNumber}/stats`),

  getDashboardStats: () => apiClient.get('/api/dashboard/stats'),

  getDryingRooms: () => apiClient.get('/api/drying-rooms'),

  getDryingRoom: (id) => apiClient.get(`/api/drying-rooms/${id}`),

  toggleAutoSpray: (roomId) =>
    apiClient.post(`/api/drying-rooms/${roomId}/toggle-auto-spray`),

  triggerSpray: (roomId, duration) =>
    apiClient.post(`/api/drying-rooms/${roomId}/spray`, null, {
      params: duration ? { duration } : {},
    }),

  stopSpray: (roomId) =>
    apiClient.post(`/api/drying-rooms/${roomId}/stop-spray`),

  getSprayLogs: (roomId) =>
    apiClient.get(`/api/drying-rooms/${roomId}/spray-logs`),

  getEnvironmentStatus: () =>
    apiClient.get('/api/dashboard/environment-status'),
};

export default apiClient;
