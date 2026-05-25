import axios from 'axios';
import { API_CONFIG } from '../config';

const apiClient = axios.create(API_CONFIG);

export const teaApi = {
  createTeaBrick: (data) => apiClient.post('/api/tea-bricks', data),

  getTeaBricks: (params = {}) => apiClient.get('/api/tea-bricks', { params }),

  getTeaBrick: (id) => apiClient.get(`/api/tea-bricks/${id}`),

  updateTeaBrick: (id, data) => apiClient.put(`/api/tea-bricks/${id}`, data),

  deleteTeaBrick: (id) => apiClient.delete(`/api/tea-bricks/${id}`),

  analyzeImage: (brickId, imageUri) => {
    const formData = new FormData();
    formData.append('file', {
      uri: imageUri,
      type: 'image/jpeg',
      name: `tea_${brickId}.jpg`,
    });
    return apiClient.post(`/api/tea-bricks/${brickId}/analyze`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  getBrickImages: (brickId) => apiClient.get(`/api/tea-bricks/${brickId}/images`),

  getBatches: () => apiClient.get('/api/batches'),

  getBatchStats: (batchNumber) => apiClient.get(`/api/batches/${batchNumber}/stats`),
};

export default apiClient;
