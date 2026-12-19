import axios from "axios";

// Automatically use Render in production (Vercel) and localhost in development
export const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const API = axios.create({
  baseURL: `${BASE_URL}/api`,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  // Don't overwrite a token a page set itself (e.g. employer pages use employerToken)
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default API;