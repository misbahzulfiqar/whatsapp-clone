import apiClient from "./client";
import { getSocketOrigin } from "./origin";

const API_ORIGIN = getSocketOrigin();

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
