import axios from "axios";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  withCredentials: true,
});

export async function registerAccount(name, email, password) {
  const response = await api.post("/auth/signup", { name, email, password });
  return response.data;
}

export async function loginAccount(email, password) {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get("/auth/me");
  return response.data;
}

export async function logoutAccount() {
  await api.post("/auth/logout");
}

export async function createAnalysis(repoUrl, preferences = {}) {
  const response = await api.post("/analyze", {
    repo_url: repoUrl.trim(),
    max_commits: preferences.maxCommits ?? 300,
    use_github: preferences.useGithubActivity ?? true,
    enable_penalties: preferences.enablePenalties ?? true,
    force: false,
  });
  return response.data;
}

export async function getAnalysisStatus(analysisId) {
  const response = await api.get(`/analyses/${encodeURIComponent(analysisId)}`);
  return response.data;
}

export async function cancelAnalysis(analysisId) {
  const response = await api.post(`/analyses/${encodeURIComponent(analysisId)}/cancel`);
  return response.data;
}

export async function getAnalysisResults(analysisId) {
  const id = encodeURIComponent(analysisId);
  const [scores, anomalies, timeline, ownership] = await Promise.all([
    api.get(`/scores/${id}`),
    api.get(`/anomalies/${id}`),
    api.get(`/timeline/${id}`),
    api.get(`/ownership/${id}`),
  ]);
  return {
    scores: scores.data,
    anomalies: anomalies.data,
    timeline: timeline.data,
    ownership: ownership.data,
  };
}

export async function getAnalysisHistory() {
  const response = await api.get("/analyses", {
    params: { limit: 8, offset: 0 },
  });
  return response.data.analyses;
}

export async function getReportPdf(analysisId) {
  const response = await api.get(
    `/reports/${encodeURIComponent(analysisId)}/pdf`,
    { responseType: "blob" },
  );
  return response.data;
}

export function getReportPdfUrl(analysisId) {
  return `${API_BASE_URL}/reports/${encodeURIComponent(analysisId)}/pdf/view`;
}

export function getErrorMessage(error) {
  if (!error.response && error.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }
  if (!error.response && error.message === "Network Error") {
    return "Cannot reach the CodeCourt backend. Start the backend and check VITE_API_BASE_URL.";
  }
  const code = error.response?.data?.error?.code;
  if (code === "github_rate_limited") {
    return "GitHub API limit has been reached. Wait for the limit reset time, then try again.";
  }
  return (
    error.response?.data?.error?.message ||
    error.response?.data?.detail ||
    error.message ||
    "Something went wrong. Please try again."
  );
}
