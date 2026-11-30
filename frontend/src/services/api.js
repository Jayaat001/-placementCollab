import axios from "axios";
import { STORAGE_KEYS } from "../utils/storage";

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").replace(/\/+$/, "");
/** Origin used for static assets such as `/uploads/<file>` avatars. */
export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, "");

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

let unauthorizedHandler = null;
/** AuthProvider registers a handler that clears the session and redirects to /login. */
export const setUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(STORAGE_KEYS.token);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const isAuthEndpoint = (url = "") => /\/auth\/(login|register|forgot-password)/.test(url);

/** Convert any axios error into an ApiError { message, errors, status }. */
export const normaliseError = (error) => {
  if (error instanceof ApiError) return error;
  const status = error?.response?.status ?? 0;
  const body = error?.response?.data;
  const message =
    (body && typeof body === "object" && body.message) ||
    (status === 0
      ? "Cannot reach the server. Please check your connection and try again."
      : "Something went wrong. Please try again.");
  const errors = body && typeof body === "object" && body.errors && typeof body.errors === "object" ? body.errors : null;
  return new ApiError(message, { status, errors });
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalised = normaliseError(error);
    if (normalised.status === 401 && !isAuthEndpoint(error?.config?.url)) {
      localStorage.removeItem(STORAGE_KEYS.token);
      localStorage.removeItem(STORAGE_KEYS.user);
      if (unauthorizedHandler) unauthorizedHandler();
    }
    return Promise.reject(normalised);
  }
);

export const unwrap = (res) => res?.data?.data;
export const unwrapList = (res) => ({
  items: Array.isArray(res?.data?.data) ? res.data.data : [],
  meta: res?.data?.meta || { total: 0, page: 1, limit: 20 },
});

/** Drop empty / null / undefined / false query params so they are not sent. */
export const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== "" && v !== null && v !== undefined && v !== false)
  );

export default api;
