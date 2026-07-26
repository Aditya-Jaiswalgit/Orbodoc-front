import { API_ROOT, handleUnauthorizedApiResponse } from "@/config/api";
import axios from "axios";

// Create axios instance
const api = axios.create({
  baseURL: API_ROOT,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Request interceptor to add token to every request
api.interceptors.request.use(
  (config) => {
    const token =
      sessionStorage.getItem("token") ||
      sessionStorage.getItem("token") ||
      sessionStorage.getItem("accessToken") ||
      sessionStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    const requestUrl = String(error.config?.url || "");
    const isAuthLoginRequest =
      requestUrl.includes("/auth/patient/login") ||
      requestUrl.includes("/auth/staff/login") ||
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/signin");

    if (error.response?.status === 401 && !isAuthLoginRequest) {
      handleUnauthorizedApiResponse(requestUrl, error.response.status);
    }
    return Promise.reject(error);
  },
);

export default api;

// Example usage:
// import api from "@/lib/axios";
// const response = await api.get("/users");
// const data = await api.post("/users", userData);
