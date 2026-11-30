function configured(value) {
  const text = String(value || "").trim();
  return text ? text.replace(/\/$/, "") : "";
}

function localPage() {
  if (typeof window === "undefined") return true;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

export function getSocketOrigin() {
  const fromEnv = configured(import.meta.env.VITE_SOCKET_URL);
  if (fromEnv) return fromEnv;
  if (!localPage()) return window.location.origin;
  return "http://localhost:5000";
}

export function getApiBaseUrl() {
  const fromEnv = configured(import.meta.env.VITE_API_URL);
  if (fromEnv) return fromEnv;
  return `${getSocketOrigin()}/api`;
}
