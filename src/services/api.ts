const envApiUrl = import.meta.env.VITE_API_URL;
export const API_URL = typeof envApiUrl === 'string' && envApiUrl.length > 0
  ? envApiUrl
  : 'http://localhost:3001';
