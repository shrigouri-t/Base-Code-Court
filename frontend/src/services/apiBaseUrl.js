const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

export function getApiBaseUrl() {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL;
  if (!configuredUrl) {
    return `http://${window.location.hostname}:8000`;
  }

  const url = new URL(configuredUrl, window.location.origin);
  if (
    LOCAL_HOSTS.has(window.location.hostname) &&
    LOCAL_HOSTS.has(url.hostname)
  ) {
    url.hostname = window.location.hostname;
  }
  return url.toString().replace(/\/+$/, "");
}
