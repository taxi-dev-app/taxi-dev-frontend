import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? '/',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    // Automatically unpack paginated object payloads { data: Array, total: number } into Array
    if (response.data && !Array.isArray(response.data) && Array.isArray(response.data.data)) {
      const arr: any = response.data.data;
      Object.assign(arr, {
        total: response.data.total,
        page: response.data.page,
        limit: response.data.limit,
        totalPages: response.data.totalPages,
        raw: response.data,
      });
      response.data = arr;
    }
    return response;
  },
  (error) => {
    return Promise.reject(error);
  }
);


