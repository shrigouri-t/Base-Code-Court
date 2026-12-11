import axios from "axios";
import { getApiBaseUrl } from "./apiBaseUrl";

const authApi = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000,
  withCredentials: true,
});

export async function register(name, email, password) {
  const response = await authApi.post("/auth/register", { name, email, password });
  return response.data.user;
}

export async function login(email, password) {
  const response = await authApi.post("/auth/login", { email, password });
  return response.data.user;
}

export async function logout() {
  await authApi.post("/auth/logout");
}

export async function getCurrentUser() {
  const response = await authApi.get("/auth/me");
  return response.data.user;
}

export async function updateCurrentUser(user) {
  const response = await authApi.put("/auth/me", user);
  return response.data.user;
}
