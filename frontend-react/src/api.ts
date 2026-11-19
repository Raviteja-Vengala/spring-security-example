import axios, { type AxiosError } from "axios";
import type { Course, Enrollment, MeResponse, Role, TokenResponse, UserRecord } from "./types";

export const tokenKey = "courseway.jwt";
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8083",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem(tokenKey);
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
api.interceptors.response.use((response) => response, (error: AxiosError) => {
  const path = error.config?.url || "";
  if (error.response?.status === 401 && !path.endsWith("/api/auth/login")) {
    sessionStorage.removeItem(tokenKey);
    window.dispatchEvent(new Event("courseway:unauthorized"));
  }
  return Promise.reject(error);
});

export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; error?: string; detail?: string } | undefined;
    if (data?.message) return data.message;
    if (data?.detail) return data.detail;
    if (data?.error) return data.error;
    if (error.response?.status === 401) return "Your session has expired. Please sign in again.";
    if (error.response?.status === 403) return "You do not have permission to do that.";
    if (!error.response) return "Could not reach the API. Check that the backend is running.";
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export const authApi = {
  async login(username: string, password: string) {
    return (await api.post<TokenResponse>("/api/auth/login", { username, password })).data;
  },
  async register(username: string, password: string) {
    return (await api.post<{ id: number; username: string; role: Role }>("/api/auth/register", { username, password })).data;
  },
  async me() {
    return (await api.get<MeResponse>("/api/me")).data;
  },
};
export const courseApi = {
  async list() { return (await api.get<Course[]>("/api/courses")).data; },
  async get(id: number) { return (await api.get<Course>("/api/courses/" + id)).data; },
  async create(title: string) { return (await api.post<Course>("/api/courses", { title })).data; },
  async update(id: number, title: string) { return (await api.put<Course>("/api/courses/" + id, { title })).data; },
};
export const enrollmentApi = {
  async mine() { return (await api.get<Enrollment[]>("/api/me/enrollments")).data; },
  async enroll(courseId: number) { return (await api.post<Enrollment>("/api/courses/" + courseId + "/enrollments")).data; },
  async drop(courseId: number) { await api.delete("/api/courses/" + courseId + "/enrollments/me"); },
  async roster(courseId: number) { return (await api.get<Enrollment[]>("/api/courses/" + courseId + "/enrollments")).data; },
};
export const adminApi = {
  async users() { return (await api.get<UserRecord[]>("/api/admin/users")).data; },
  async setRole(id: number, role: Role) { return (await api.put<UserRecord>("/api/admin/users/" + id + "/role", { role })).data; },
};