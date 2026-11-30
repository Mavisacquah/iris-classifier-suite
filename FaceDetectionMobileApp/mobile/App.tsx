import React, { useEffect, useState } from "react";
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from "react-native";
import { BackendConfigModal } from "./components/BackendConfigModal";
import { HomeScreen } from "./app/HomeScreen";
import { ImageSelectionScreen, SelectedImage } from "./app/ImageSelectionScreen";
import { DetectionScreen } from "./app/DetectionScreen";
import { ResultsScreen } from "./app/ResultsScreen";
import { HistoryScreen } from "./app/HistoryScreen";
import { checkBackendHealth } from "./services/api";
import {
  clearAllHistory,
  deleteHistoryItem,
  getStoredHistory,
  saveDetectionToHistory,
} from "./services/storage";
import { DetectionHistoryItem, DetectionResponse } from "./types/detection";

type Screen = "home" | "select" | "detect" | "results" | "history";

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("home");
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const [detectionResult, setDetectionResult] = useState<DetectionResponse | null>(null);
  const [history, setHistory] = useState<DetectionHistoryItem[]>([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Load history and verify backend connectivity on startup
  useEffect(() => {
    loadHistory();
    verifyBackend();
  }, []);

  const loadHistory = async () => {
    const stored = await getStoredHistory();
    setHistory(stored);
  };

  const verifyBackend = async () => {
    const res = await checkBackendHealth();
    setBackendOnline(res.online);
  };

  // 1. User picks an image from camera or gallery
  const handleImageSelected = (image: SelectedImage) => {
    setSelectedImage(image);
    setCurrentScreen("detect");
  };

  // 2. Detection completes successfully
  const handleDetectionComplete = async (result: DetectionResponse) => {
    setDetectionResult(result);

    // Save session automatically to local AsyncStorage history
    if (selectedImage) {
      const historyItem: DetectionHistoryItem = {
        id: `detect_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        timestamp: Date.now(),
        imageUri: selectedImage.uri,
        result,
      };
      const updatedHistory = await saveDetectionToHistory(historyItem);
      setHistory(updatedHistory);
    }

    setCurrentScreen("results");
  };

  // 3. User selects a past session from History
  const handleSelectHistorySession = (item: DetectionHistoryItem) => {
    setSelectedImage({
      uri: item.imageUri,
      width: item.result.image?.width || 800,
      height: item.result.image?.height || 600,
      fileName: item.result.image?.filename || "History Capture",
      mimeType: "image/jpeg",
    });
    setDetectionResult(item.result);
    setCurrentScreen("results");
  };

  // 4. Delete single history item
  const handleDeleteHistoryItem = async (id: string) => {
    const updated = await deleteHistoryItem(id);
    setHistory(updated);
  };

  // 5. Clear all history
  const handleClearAllHistory = async () => {
    await clearAllHistory();
    setHistory([]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0f1d" />
      <View style={styles.mainContainer}>
        {currentScreen === "home" && (
          <HomeScreen
            onStartDetection={() => setCurrentScreen("select")}
            onViewHistory={() => setCurrentScreen("history")}
            onOpenSettings={() => setShowConfigModal(true)}
            backendOnline={backendOnline}
            historyCount={history.length}
          />
        )}

        {currentScreen === "select" && (
          <ImageSelectionScreen
            onImageSelected={handleImageSelected}
            onCancel={() => setCurrentScreen("home")}
          />
        )}

        {currentScreen === "detect" && selectedImage && (
          <DetectionScreen
            image={selectedImage}
            onDetectionComplete={handleDetectionComplete}
            onChangeImage={() => setCurrentScreen("select")}
            onOpenSettings={() => setShowConfigModal(true)}
          />
        )}

        {currentScreen === "results" && selectedImage && detectionResult && (
          <ResultsScreen
            imageUri={selectedImage.uri}
            result={detectionResult}
            onDetectAnother={() => {
              setSelectedImage(null);
              setDetectionResult(null);
              setCurrentScreen("select");
            }}
            onViewHistory={() => setCurrentScreen("history")}
          />
        )}

        {currentScreen === "history" && (
          <HistoryScreen
            history={history}
            onSelectSession={handleSelectHistorySession}
            onDeleteItem={handleDeleteHistoryItem}
            onClearAll={handleClearAllHistory}
            onBack={() => setCurrentScreen("home")}
            onStartNew={() => setCurrentScreen("select")}
          />
        )}
      </View>

      {/* Backend URL Configuration Modal */}
      <BackendConfigModal
        visible={showConfigModal}
        onClose={() => setShowConfigModal(false)}
        onSaved={(_newUrl) => {
          verifyBackend();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#030712",
    alignItems: "center",
  },
  mainContainer: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
    backgroundColor: "#0a0f1d",
    borderLeftWidth: Platform.OS === "web" ? 1 : 0,
    borderRightWidth: Platform.OS === "web" ? 1 : 0,
    borderColor: "#1e293b",
  },
});
