import React, { useState } from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

export interface SelectedImage {
  uri: string;
  width: number;
  height: number;
  fileName: string;
  mimeType: string;
  fileSize?: number;
}

interface ImageSelectionScreenProps {
  onImageSelected: (image: SelectedImage) => void;
  onCancel: () => void;
}

export const ImageSelectionScreen: React.FC<ImageSelectionScreenProps> = ({
  onImageSelected,
  onCancel,
}) => {
  const [loading, setLoading] = useState(false);

  // Take photo using device camera
  const handleTakePhoto = async () => {
    try {
      setLoading(true);
      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Camera Permission Required",
          "FaceDetect AI needs camera access to capture a face photo. Please enable camera access in your device settings.",
          [{ text: "OK" }]
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const fileName = asset.fileName || `camera_${Date.now()}.jpg`;
        const mimeType = asset.mimeType || "image/jpeg";

        onImageSelected({
          uri: asset.uri,
          width: asset.width || 800,
          height: asset.height || 600,
          fileName,
          mimeType,
          fileSize: asset.fileSize,
        });
      }
    } catch (err: any) {
      Alert.alert("Camera Error", err.message || "Failed to capture image.");
    } finally {
      setLoading(false);
    }
  };

  // Pick image from phone gallery
  const handlePickFromGallery = async () => {
    try {
      setLoading(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Gallery Permission Required",
          "FaceDetect AI needs gallery access to select photos. Please enable photo access in your device settings.",
          [{ text: "OK" }]
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const fileName = asset.fileName || `gallery_${Date.now()}.jpg`;
        const mimeType = asset.mimeType || "image/jpeg";

        onImageSelected({
          uri: asset.uri,
          width: asset.width || 800,
          height: asset.height || 600,
          fileName,
          mimeType,
          fileSize: asset.fileSize,
        });
      }
    } catch (err: any) {
      Alert.alert("Gallery Error", err.message || "Failed to select image.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top bar */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onCancel}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Image</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.sectionHeading}>Choose Input Method</Text>
      <Text style={styles.sectionSubtitle}>
        Capture a fresh photo or pick an existing portrait or group image from your gallery.
      </Text>

      {/* Action Cards */}
      <View style={styles.optionsContainer}>
        {/* Camera Option */}
        <TouchableOpacity
          style={styles.optionCard}
          onPress={handleTakePhoto}
          disabled={loading}
          activeOpacity={0.85}
        >
          <View style={[styles.iconCircle, { backgroundColor: "#312e81" }]}>
            <Text style={styles.optionEmoji}>📷</Text>
          </View>
          <View style={styles.optionTextContainer}>
            <Text style={styles.optionTitle}>Take Photo with Camera</Text>
            <Text style={styles.optionDesc}>
              Use your device's camera to photograph a person or group in real-time.
            </Text>
          </View>
          <Text style={styles.arrowIcon}>›</Text>
        </TouchableOpacity>

        {/* Gallery Option */}
        <TouchableOpacity
          style={styles.optionCard}
          onPress={handlePickFromGallery}
          disabled={loading}
          activeOpacity={0.85}
        >
          <View style={[styles.iconCircle, { backgroundColor: "#065f46" }]}>
            <Text style={styles.optionEmoji}>🖼️</Text>
          </View>
          <View style={styles.optionTextContainer}>
            <Text style={styles.optionTitle}>Upload from Gallery</Text>
            <Text style={styles.optionDesc}>
              Select any saved picture, selfie, or crowded group photo from albums.
            </Text>
          </View>
          <Text style={styles.arrowIcon}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Best Practices / Photography Tips */}
      <View style={styles.tipsCard}>
        <View style={styles.tipsHeader}>
          <Text style={styles.tipsHeaderEmoji}>💡</Text>
          <Text style={styles.tipsHeaderTitle}>Tips for Best Accuracy</Text>
        </View>

        <View style={styles.tipItem}>
          <Text style={styles.tipBullet}>✓</Text>
          <Text style={styles.tipText}>
            Ensure faces are clearly illuminated without heavy shadows.
          </Text>
        </View>

        <View style={styles.tipItem}>
          <Text style={styles.tipBullet}>✓</Text>
          <Text style={styles.tipText}>
            Frontal and slight angle views yield the highest confidence scores.
          </Text>
        </View>

        <View style={styles.tipItem}>
          <Text style={styles.tipBullet}>✓</Text>
          <Text style={styles.tipText}>
            Ultralytics YOLO model-3 supports multiple faces in a single frame.
          </Text>
        </View>
      </View>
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
    marginBottom: 24,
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
  sectionHeading: {
    fontSize: 26,
    fontWeight: "900",
    color: "#f8fafc",
    letterSpacing: -0.5,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 24,
  },
  optionsContainer: {
    gap: 16,
    marginBottom: 30,
  },
  optionCard: {
    backgroundColor: "#111827",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  optionEmoji: {
    fontSize: 26,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 12,
    color: "#64748b",
    lineHeight: 17,
  },
  arrowIcon: {
    fontSize: 24,
    color: "#475569",
    fontWeight: "300",
    marginLeft: 8,
  },
  tipsCard: {
    backgroundColor: "#0f172a",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 18,
  },
  tipsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  tipsHeaderEmoji: {
    fontSize: 18,
  },
  tipsHeaderTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#e2e8f0",
    letterSpacing: 0.3,
  },
  tipItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 10,
  },
  tipBullet: {
    color: "#10b981",
    fontSize: 13,
    fontWeight: "800",
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: "#94a3b8",
    lineHeight: 18,
  },
});
