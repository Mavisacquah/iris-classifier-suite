import AsyncStorage from "@react-native-async-storage/async-storage";
import { DetectionHistoryItem } from "../types/detection";

const HISTORY_STORAGE_KEY = "@facedetect_ai_history_v1";
const BACKEND_URL_STORAGE_KEY = "@facedetect_ai_backend_url";
const MAX_HISTORY_ITEMS = 30;

export async function getStoredHistory(): Promise<DetectionHistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Error reading detection history from storage:", error);
    return [];
  }
}

export async function saveDetectionToHistory(
  item: DetectionHistoryItem
): Promise<DetectionHistoryItem[]> {
  try {
    const currentHistory = await getStoredHistory();
    // Prepend new item, remove duplicates if any
    const updated = [item, ...currentHistory.filter((h) => h.id !== item.id)].slice(
      0,
      MAX_HISTORY_ITEMS
    );
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.error("Error saving detection to storage:", error);
    return [];
  }
}

export async function deleteHistoryItem(id: string): Promise<DetectionHistoryItem[]> {
  try {
    const current = await getStoredHistory();
    const updated = current.filter((h) => h.id !== id);
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.error("Error deleting history item:", error);
    return [];
  }
}

export async function clearAllHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (error) {
    console.error("Error clearing history:", error);
  }
}

export async function getStoredBackendUrl(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(BACKEND_URL_STORAGE_KEY);
  } catch {
    return null;
  }
}

export async function saveStoredBackendUrl(url: string): Promise<void> {
  try {
    await AsyncStorage.setItem(BACKEND_URL_STORAGE_KEY, url.trim().replace(/\/$/, ""));
  } catch (error) {
    console.error("Error saving backend URL:", error);
  }
}
