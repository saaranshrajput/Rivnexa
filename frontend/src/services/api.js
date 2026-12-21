import axios from "axios";

const configuredApiUrl =
  import.meta.env.VITE_API_URL || "https://rivnexa-7l3c.onrender.com/api";
const trimmedApiUrl = configuredApiUrl.replace(/\/+$/, "");
const apiBaseUrl = trimmedApiUrl.endsWith("/api")
  ? trimmedApiUrl
  : `${trimmedApiUrl}/api`;

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("rivnexa_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export default api;
