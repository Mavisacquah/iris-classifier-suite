import { Platform } from "react-native";
import { BackendHealth, DetectionResponse } from "../types/detection";
import { getStoredBackendUrl } from "./storage";

// Production backend URL (set after deploying to Render)
// IMPORTANT: Update this URL after deploying the backend to Render.com
const PRODUCTION_BACKEND_URL = "https://facedetect-ai-backend.onrender.com";

// Default backend endpoint based on target platform
export function getDefaultBackendUrl(): string {
  // In production web builds, always use the deployed backend
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const hostname = window.location?.hostname || "";
    // If running on a deployed site (not localhost), use production backend
    if (hostname !== "localhost" && hostname !== "127.0.0.1") {
      return PRODUCTION_BACKEND_URL;
    }
  }
  if (Platform.OS === "android") {
    // Android emulator loops back to host via 10.0.2.2
    return "http://10.0.2.2:8000";
  }
  // iOS simulator, macOS, and local Web preview connect to localhost
  return "http://localhost:8000";
}

export async function getActiveBackendUrl(): Promise<string> {
  const customUrl = await getStoredBackendUrl();
  if (customUrl && customUrl.length > 5) {
    return customUrl;
  }
  return getDefaultBackendUrl();
}

export async function checkBackendHealth(): Promise<{
  online: boolean;
  health?: BackendHealth;
  error?: string;
  url: string;
}> {
  const baseUrl = await getActiveBackendUrl();
  const endpoint = `${baseUrl}/health`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(endpoint, {
      method: "GET",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      const data: BackendHealth = await response.json();
      return { online: true, health: data, url: baseUrl };
    } else {
      return {
        online: false,
        error: `Server responded with status ${response.status}`,
        url: baseUrl,
      };
    }
  } catch (err: any) {
    let message = "Could not connect to backend server.";
    if (err.name === "AbortError") {
      message = "Connection timed out (6s). Check if server is running.";
    } else if (err.message) {
      message = err.message;
    }
    return { online: false, error: message, url: baseUrl };
  }
}

export async function sendImageForFaceDetection(
  imageUri: string,
  fileName = "capture.jpg",
  mimeType = "image/jpeg"
): Promise<DetectionResponse> {
  const baseUrl = await getActiveBackendUrl();
  const endpoint = `${baseUrl}/detect`;

  // Create multipart FormData
  const formData = new FormData();

  if (Platform.OS === "web") {
    // Web environment: fetch blob from blob: or data: URI
    const response = await fetch(imageUri);
    const blob = await response.blob();
    formData.append("file", blob, fileName);
  } else {
    // React Native native file upload format
    formData.append("file", {
      uri: imageUri,
      name: fileName,
      type: mimeType,
    } as any);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000); // 45 seconds for AI inference

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      body: formData,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });

    clearTimeout(timeoutId);

    const responseText = await response.text();
    let responseData: any;

    try {
      responseData = JSON.parse(responseText);
    } catch {
      throw new Error(`Server returned invalid JSON: ${responseText.slice(0, 150)}`);
    }

    if (!response.ok) {
      const detailMessage =
        responseData.detail || responseData.error || responseData.message || "Face detection failed.";
      throw new Error(detailMessage);
    }

    return responseData as DetectionResponse;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      throw new Error("Detection request timed out after 45s. The AI model may be loading or cold starting.");
    }
    throw err;
  }
}
