import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

export function extractErrorMessage(error, fallback = 'Something went wrong') {
  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

export const healthApi = {
  check: async () => {
    const { data } = await apiClient.get('/health');
    return data;
  },
};

export const ticketApi = {
  getStats: async () => {
    const { data } = await apiClient.get('/tickets/stats');
    return data.stats;
  },
  getAll: async (params = {}) => {
    const { data } = await apiClient.get('/tickets', { params });
    return data.tickets;
  },
  getById: async (id) => {
    const { data } = await apiClient.get(`/tickets/${id}`);
    return data.ticket;
  },
  create: async (payload) => {
    const { data } = await apiClient.post('/tickets', payload);
    return data.ticket;
  },
  update: async (id, payload) => {
    const { data } = await apiClient.put(`/tickets/${id}`, payload);
    return data.ticket;
  },
  assign: async (id, assignedAgent) => {
    const { data } = await apiClient.patch(`/tickets/${id}/assign`, {
      assignedAgent,
    });
    return data.ticket;
  },
  updateStatus: async (id, status) => {
    const { data } = await apiClient.patch(`/tickets/${id}/status`, {
      status,
    });
    return data.ticket;
  },
  addMessage: async (id, payload) => {
    const { data } = await apiClient.post(`/tickets/${id}/messages`, payload);
    return data.ticket;
  },
  remove: async (id) => {
    const { data } = await apiClient.delete(`/tickets/${id}`);
    return data;
  },
};

export const faqApi = {
  getAll: async (params = {}) => {
    const { data } = await apiClient.get('/faqs', { params });
    return data.faqs;
  },
  create: async (payload) => {
    const { data } = await apiClient.post('/faqs', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await apiClient.put(`/faqs/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await apiClient.delete(`/faqs/${id}`);
    return data;
  },
  reindex: async (force = false) => {
    const { data } = await apiClient.post('/faqs/reindex', { force });
    return data;
  },
};

export const aiApi = {
  chat: async (question) => {
    const { data } = await apiClient.post('/ai/chat', { question });
    return data;
  },
  suggestReply: async (ticketId) => {
    const { data } = await apiClient.post(`/ai/suggest-reply/${ticketId}`);
    return data;
  },
};

export default apiClient;
