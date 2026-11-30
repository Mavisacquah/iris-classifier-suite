import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { sendImageForFaceDetection } from "../services/api";
import { DetectionResponse } from "../types/detection";
import { SelectedImage } from "./ImageSelectionScreen";

interface DetectionScreenProps {
  image: SelectedImage;
  onDetectionComplete: (result: DetectionResponse) => void;
  onChangeImage: () => void;
  onOpenSettings: () => void;
}

export const DetectionScreen: React.FC<DetectionScreenProps> = ({
  image,
  onDetectionComplete,
  onChangeImage,
  onOpenSettings,
}) => {
  const [loading, setLoading] = useState(false);
  const [stageText, setStageText] = useState("Ready for inference");
  const [error, setError] = useState<string | null>(null);

  // Progressive loading messages while waiting for API
  useEffect(() => {
    let timer1: any;
    let timer2: any;
    let timer3: any;

    if (loading) {
      setStageText("Uploading image to FastAPI backend...");
      timer1 = setTimeout(() => {
        setStageText("Calling deployed Ultralytics YOLO model-3...");
      }, 1200);
      timer2 = setTimeout(() => {
        setStageText("Running face detection neural network...");
      }, 3500);
      timer3 = setTimeout(() => {
        setStageText("Extracting face coordinates & confidence...");
      }, 6500);
    } else {
      setStageText("Ready for inference");
    }

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
  }, [loading]);

  const handleRunDetection = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await sendImageForFaceDetection(
        image.uri,
        image.fileName,
        image.mimeType
      );
      onDetectionComplete(response);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during face detection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onChangeImage}
          disabled={loading}
        >
          <Text style={styles.backButtonText}>← Choose Another</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Image Preview</Text>
        <View style={{ width: 80 }} />
      </View>

      {/* Image Preview Box */}
      <View style={styles.previewContainer}>
        <Image
          source={{ uri: image.uri }}
          style={styles.previewImage}
          resizeMode="contain"
        />

        {/* Loading Overlay */}
        {loading && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingSpinnerCard}>
              <ActivityIndicator size="large" color="#818cf8" />
              <Text style={styles.loadingTitle}>Processing Image</Text>
              <Text style={styles.loadingSubtitle}>{stageText}</Text>
            </View>
          </View>
        )}
      </View>

      {/* Image Metadata Bar */}
      <View style={styles.metadataCard}>
        <View style={styles.metaCol}>
          <Text style={styles.metaLabel}>FILE NAME</Text>
          <Text style={styles.metaValue} numberOfLines={1}>
            {image.fileName}
          </Text>
        </View>

        <View style={styles.metaCol}>
          <Text style={styles.metaLabel}>DIMENSIONS</Text>
          <Text style={styles.metaValue}>
            {image.width} × {image.height} px
          </Text>
        </View>

        <View style={styles.metaCol}>
          <Text style={styles.metaLabel}>MODEL</Text>
          <Text style={styles.metaValue}>model-3</Text>
        </View>
      </View>

      {/* Error Message */}
      {error && (
        <View style={styles.errorCard}>
          <View style={styles.errorHeader}>
            <Text style={styles.errorEmoji}>⚠️</Text>
            <Text style={styles.errorTitle}>Detection Failed</Text>
          </View>
          <Text style={styles.errorDesc}>{error}</Text>

          {error.includes("Ultralytics API credentials are not configured") && (
            <Text style={styles.errorHint}>
              💡 Tip: Open <Text style={{ fontFamily: "monospace" }}>backend/.env</Text> and enter your real Ultralytics API key and deployment URL.
            </Text>
          )}

          {error.includes("Could not connect") && (
            <TouchableOpacity style={styles.configButton} onPress={onOpenSettings}>
              <Text style={styles.configButtonText}>Configure Backend URL →</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <TouchableOpacity
        style={[styles.detectButton, loading && styles.buttonDisabled]}
        onPress={handleRunDetection}
        disabled={loading}
        activeOpacity={0.88}
      >
        {loading ? (
          <View style={styles.buttonLoadingRow}>
            <ActivityIndicator size="small" color="#ffffff" />
            <Text style={styles.detectButtonText}>Analyzing Faces…</Text>
          </View>
        ) : (
          <View style={styles.buttonLoadingRow}>
            <Text style={styles.detectIcon}>⚡</Text>
            <Text style={styles.detectButtonText}>Detect Faces with model-3</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.changeButton}
        onPress={onChangeImage}
        disabled={loading}
      >
        <Text style={styles.changeButtonText}>Pick a Different Photo</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#1e293b",
  },
  backButtonText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#f8fafc",
  },
  previewContainer: {
    width: "100%",
    height: 380,
    backgroundColor: "#020617",
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#1e293b",
    marginBottom: 16,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(2, 6, 23, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  loadingSpinnerCard: {
    backgroundColor: "#0f172a",
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
    width: "100%",
    maxWidth: 280,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  loadingTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#f8fafc",
    marginTop: 14,
  },
  loadingSubtitle: {
    fontSize: 12,
    color: "#94a3b8",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  metadataCard: {
    flexDirection: "row",
    backgroundColor: "#111827",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 14,
    marginBottom: 20,
    gap: 8,
  },
  metaCol: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#64748b",
    letterSpacing: 1,
    marginBottom: 3,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: "700",
    color: "#f1f5f9",
  },
  errorCard: {
    backgroundColor: "rgba(239, 68, 68, 0.1)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    padding: 16,
    marginBottom: 20,
  },
  errorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  errorEmoji: {
    fontSize: 18,
  },
  errorTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#f87171",
  },
  errorDesc: {
    fontSize: 12,
    color: "#fca5a5",
    lineHeight: 18,
  },
  errorHint: {
    fontSize: 11,
    color: "#e2e8f0",
    marginTop: 8,
    lineHeight: 16,
  },
  configButton: {
    marginTop: 10,
    alignSelf: "flex-start",
    backgroundColor: "#ef4444",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  configButtonText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
  detectButton: {
    backgroundColor: "#6366f1",
    borderRadius: 18,
    paddingVertical: 18,
    alignItems: "center",
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 6,
    marginBottom: 12,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonLoadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detectIcon: {
    fontSize: 18,
  },
  detectButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  changeButton: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  changeButtonText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
  },
});
