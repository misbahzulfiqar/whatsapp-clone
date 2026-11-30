import apiClient from "./client";

const API_ORIGIN =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export function getUploadUrl(relativePath) {
  if (!relativePath) return "";
  if (relativePath.startsWith("http")) return relativePath;
  return `${API_ORIGIN}${relativePath}`;
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  return apiClient.post("/uploads", formData, {
    headers: {
      "Content-Type": undefined,
    },
  });
}
