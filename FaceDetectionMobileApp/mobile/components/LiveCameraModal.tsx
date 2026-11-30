import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import type { SelectedImage } from "../app/ImageSelectionScreen";

interface LiveCameraModalProps {
  visible: boolean;
  onClose: () => void;
  onCapture: (image: SelectedImage) => void;
}

export const LiveCameraModal: React.FC<LiveCameraModalProps> = ({
  visible,
  onClose,
  onCapture,
}) => {
  const [facing, setFacing] = useState<"front" | "back">("front");
  const [capturing, setCapturing] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webReady, setWebReady] = useState(false);

  // Native Expo Camera
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();

  // Web HTML5 Video
  const videoRef = useRef<any>(null);
  const streamRef = useRef<any>(null);

  const stopWebStream = () => {
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks?.() || [];
      tracks.forEach((t: any) => t.stop());
      streamRef.current = null;
    }
    setWebReady(false);
  };

  useEffect(() => {
    if (!visible) {
      stopWebStream();
      setWebError(null);
      return;
    }

    if (Platform.OS !== "web") {
      if (!permission?.granted) {
        requestPermission();
      }
      return;
    }

    let cancelled = false;
    const startWebCamera = async () => {
      setWebError(null);
      setWebReady(false);
      stopWebStream();

      try {
        const nav: any = typeof navigator !== "undefined" ? navigator : null;
        if (!nav?.mediaDevices?.getUserMedia) {
          setWebError(
            "Camera API is unavailable in this browser context. Please allow camera access or upload an image."
          );
          return;
        }

        const stream = await nav.mediaDevices.getUserMedia({
          video: {
            facingMode: facing === "front" ? "user" : "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t: any) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setWebReady(true);
        }
      } catch (err: any) {
        if (!cancelled) {
          setWebError(
            err?.message ||
              "Could not access webcam. Check browser camera permissions."
          );
        }
      }
    };

    startWebCamera();

    return () => {
      cancelled = true;
      stopWebStream();
    };
  }, [visible, facing]);

  const handleToggleFacing = () => {
    setFacing((prev) => (prev === "front" ? "back" : "front"));
  };

  const handleCapture = async () => {
    if (capturing) return;
    setCapturing(true);

    try {
      if (Platform.OS === "web") {
        const video = videoRef.current;
        if (!video || !video.videoWidth || !video.videoHeight) {
          setWebError("Camera stream is not ready yet.");
          return;
        }

        const doc: any = typeof document !== "undefined" ? document : null;
        if (!doc) return;

        const canvas = doc.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        if (facing === "front") {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const dataUrl: string = canvas.toDataURL("image/jpeg", 0.92);
        stopWebStream();

        onCapture({
          uri: dataUrl,
          width: canvas.width,
          height: canvas.height,
          fileName: `face_capture_${Date.now()}.jpg`,
          mimeType: "image/jpeg",
        });
      } else {
        if (!cameraRef.current) return;
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.9,
        });
        if (photo?.uri) {
          onCapture({
            uri: photo.uri,
            width: photo.width || 1080,
            height: photo.height || 1440,
            fileName: `face_capture_${Date.now()}.jpg`,
            mimeType: "image/jpeg",
          });
        }
      }
    } catch (err: any) {
      setWebError(err?.message || "Failed to capture photo.");
    } finally {
      setCapturing(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.topBtn} onPress={onClose}>
            <Text style={styles.topBtnText}>✕ Close</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Capture Face</Text>
          <TouchableOpacity style={styles.topBtn} onPress={handleToggleFacing}>
            <Text style={styles.topBtnText}>🔄 Flip</Text>
          </TouchableOpacity>
        </View>

        {/* Camera Viewport */}
        <View style={styles.viewport}>
          {Platform.OS === "web" ? (
            webError ? (
              <View style={styles.centerBox}>
                <Text style={styles.errorEmoji}>📷</Text>
                <Text style={styles.errorTitle}>Camera Unavailable</Text>
                <Text style={styles.errorText}>{webError}</Text>
                <TouchableOpacity style={styles.closeAltBtn} onPress={onClose}>
                  <Text style={styles.closeAltBtnText}>
                    Use Image Upload Instead
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.webVideoWrap}>
                {React.createElement("video", {
                  ref: videoRef,
                  autoPlay: true,
                  playsInline: true,
                  muted: true,
                  style: {
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform: facing === "front" ? "scaleX(-1)" : "none",
                  },
                })}
                {!webReady && (
                  <View style={styles.loadingOverlay}>
                    <ActivityIndicator size="large" color="#818cf8" />
                    <Text style={styles.loadingText}>Starting camera...</Text>
                  </View>
                )}
              </View>
            )
          ) : !permission?.granted ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorEmoji}>🔒</Text>
              <Text style={styles.errorTitle}>Camera Permission Needed</Text>
              <Text style={styles.errorText}>
                Grant camera access so FaceDetect AI can capture your face for verification.
              </Text>
              <TouchableOpacity
                style={styles.closeAltBtn}
                onPress={requestPermission}
              >
                <Text style={styles.closeAltBtnText}>Grant Permission</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <CameraView
              ref={cameraRef}
              style={styles.nativeCamera}
              facing={facing}
            />
          )}

          {/* Face Alignment Guide */}
          {((Platform.OS === "web" && webReady && !webError) ||
            (Platform.OS !== "web" && permission?.granted)) && (
            <View style={styles.guideOverlay} pointerEvents="none">
              <View style={styles.faceOval} />
              <Text style={styles.guideHint}>
                Position your face inside the frame
              </Text>
            </View>
          )}
        </View>

        {/* Bottom Shutter Controls */}
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[
              styles.shutterOuter,
              (capturing ||
                (Platform.OS === "web" && (!webReady || !!webError)) ||
                (Platform.OS !== "web" && !permission?.granted)) &&
                styles.shutterDisabled,
            ]}
            onPress={handleCapture}
            disabled={
              capturing ||
              (Platform.OS === "web" && (!webReady || !!webError)) ||
              (Platform.OS !== "web" && !permission?.granted)
            }
            activeOpacity={0.8}
          >
            <View style={styles.shutterInner}>
              {capturing && <ActivityIndicator color="#0a0f1d" />}
            </View>
          </TouchableOpacity>
          <Text style={styles.shutterLabel}>
            {capturing ? "Capturing..." : "Tap to Capture Face"}
          </Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#060913",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: "#0a0f1d",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
  },
  topBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#1e293b",
  },
  topBtnText: {
    color: "#e2e8f0",
    fontSize: 13,
    fontWeight: "600",
  },
  title: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  viewport: {
    flex: 1,
    position: "relative",
    backgroundColor: "#000000",
    justifyContent: "center",
    alignItems: "center",
  },
  webVideoWrap: {
    width: "100%",
    height: "100%",
    position: "relative",
  },
  nativeCamera: {
    width: "100%",
    height: "100%",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 29, 0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#cbd5e1",
    marginTop: 12,
    fontSize: 14,
  },
  guideOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  faceOval: {
    width: 230,
    height: 300,
    borderRadius: 140,
    borderWidth: 2.5,
    borderColor: "rgba(99, 102, 241, 0.85)",
    borderStyle: "dashed",
  },
  guideHint: {
    marginTop: 16,
    color: "#f8fafc",
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 13,
    fontWeight: "600",
    overflow: "hidden",
  },
  centerBox: {
    padding: 28,
    alignItems: "center",
    maxWidth: 340,
  },
  errorEmoji: {
    fontSize: 42,
    marginBottom: 12,
  },
  errorTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
  },
  errorText: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  closeAltBtn: {
    backgroundColor: "#4f46e5",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  closeAltBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  bottomBar: {
    paddingVertical: 22,
    backgroundColor: "#0a0f1d",
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
    alignItems: "center",
  },
  shutterOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: "#818cf8",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(99, 102, 241, 0.15)",
  },
  shutterDisabled: {
    opacity: 0.4,
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
  },
  shutterLabel: {
    color: "#94a3b8",
    fontSize: 13,
    marginTop: 10,
    fontWeight: "600",
  },
});
