import React, { useState } from "react";
import {
  Image,
  LayoutChangeEvent,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { BoundingBoxOverlay } from "../components/BoundingBoxOverlay";
import { DetectionResponse } from "../types/detection";

interface ResultsScreenProps {
  imageUri: string;
  result: DetectionResponse;
  onDetectAnother: () => void;
  onViewHistory: () => void;
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  imageUri,
  result,
  onDetectAnother,
  onViewHistory,
}) => {
  const [showBoxes, setShowBoxes] = useState(true);
  const [containerDimensions, setContainerDimensions] = useState({ width: 0, height: 0 });

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setContainerDimensions({ width, height });
    }
  };

  const faces = result.faces || [];
  const faceCount = result.faces_detected ?? faces.length;
  const hasFaces = faceCount > 0;

  // Calculate average confidence
  const avgConfidence = hasFaces
    ? (
        (faces.reduce((acc, f) => acc + (f.confidence || 0), 0) / faceCount) *
        100
      ).toFixed(1)
    : "0.0";

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerEyebrow}>DETECTION RESULTS · MODEL-3</Text>
          <Text style={styles.headerTitle}>Inference Complete</Text>
        </View>

        <TouchableOpacity style={styles.historyBtn} onPress={onViewHistory}>
          <Text style={styles.historyBtnText}>History 📂</Text>
        </TouchableOpacity>
      </View>

      {/* Main Image with Scaled Bounding Box Overlay */}
      <View style={styles.imageCard}>
        <View style={styles.imageViewer} onLayout={handleLayout}>
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
          />

          {/* Bounding Box Overlay scaled to layout */}
          {containerDimensions.width > 0 && containerDimensions.height > 0 && (
            <BoundingBoxOverlay
              faces={faces}
              originalWidth={result.image?.width || 800}
              originalHeight={result.image?.height || 600}
              containerWidth={containerDimensions.width}
              containerHeight={containerDimensions.height}
              visible={showBoxes}
            />
          )}
        </View>

        {/* Toggle Bar */}
        <View style={styles.toggleBar}>
          <View style={styles.toggleLabelRow}>
            <Text style={styles.toggleEmoji}>🎯</Text>
            <Text style={styles.toggleText}>
              {showBoxes ? "Bounding Boxes Visible" : "Clean Photo View"}
            </Text>
          </View>
          <Switch
            value={showBoxes}
            onValueChange={setShowBoxes}
            trackColor={{ false: "#334155", true: "#6366f1" }}
            thumbColor={showBoxes ? "#ffffff" : "#94a3b8"}
          />
        </View>
      </View>

      {/* Primary Status Banner */}
      <View
        style={[
          styles.statusBanner,
          hasFaces ? styles.statusBannerSuccess : styles.statusBannerWarning,
        ]}
      >
        <View style={styles.statusLeft}>
          <Text style={styles.statusEmoji}>{hasFaces ? "✅" : "ℹ️"}</Text>
          <View>
            <Text style={styles.statusTitle}>
              {hasFaces
                ? `${faceCount} Face${faceCount === 1 ? "" : "s"} Detected`
                : "No Faces Detected"}
            </Text>
            <Text style={styles.statusDesc}>{result.status_message}</Text>
          </View>
        </View>

        {hasFaces && (
          <View style={styles.confidencePill}>
            <Text style={styles.confidencePillText}>{avgConfidence}% Avg</Text>
          </View>
        )}
      </View>

      {/* Key Metrics Grid */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>FACES FOUND</Text>
          <Text style={[styles.metricValue, { color: hasFaces ? "#38bdf8" : "#94a3b8" }]}>
            {faceCount}
          </Text>
          <Text style={styles.metricSub}>count</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>AVG CONFIDENCE</Text>
          <Text style={[styles.metricValue, { color: "#a855f7" }]}>
            {hasFaces ? `${avgConfidence}%` : "N/A"}
          </Text>
          <Text style={styles.metricSub}>probability</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>LATENCY</Text>
          <Text style={[styles.metricValue, { color: "#10b981" }]}>
            {result.latency_ms ? `${Math.round(result.latency_ms)}ms` : "Fast"}
          </Text>
          <Text style={styles.metricSub}>inference time</Text>
        </View>
      </View>

      {/* Individual Detected Faces Breakdown */}
      {hasFaces && (
        <View style={styles.facesListSection}>
          <Text style={styles.sectionHeader}>DETECTION DETAILS</Text>

          {faces.map((face) => (
            <View key={`face-detail-${face.id}`} style={styles.faceCard}>
              <View style={styles.faceCardHeader}>
                <View style={styles.faceBadge}>
                  <Text style={styles.faceBadgeText}>FACE #{face.id}</Text>
                </View>
                <Text style={styles.faceConfidenceText}>{face.confidence_percent} Match</Text>
              </View>

              {/* Confidence Progress Bar */}
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.min(100, Math.max(5, face.confidence * 100))}%` },
                  ]}
                />
              </View>

              {/* Coordinates breakdown */}
              <View style={styles.coordsRow}>
                <Text style={styles.coordText}>
                  Coordinates: X: {Math.round(face.box.x1)} - {Math.round(face.box.x2)} px
                </Text>
                <Text style={styles.coordText}>
                  Size: {Math.round(face.box.width)} × {Math.round(face.box.height)} px
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Actions */}
      <TouchableOpacity
        style={styles.primaryActionButton}
        onPress={onDetectAnother}
        activeOpacity={0.88}
      >
        <Text style={styles.primaryActionText}>Detect Another Image</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryActionButton}
        onPress={onViewHistory}
        activeOpacity={0.85}
      >
        <Text style={styles.secondaryActionText}>View Local Detection History</Text>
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
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginBottom: 20,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#818cf8",
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: "#f8fafc",
    letterSpacing: -0.5,
  },
  historyBtn: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  historyBtnText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "700",
  },
  imageCard: {
    backgroundColor: "#020617",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#1e293b",
    overflow: "hidden",
    marginBottom: 16,
  },
  imageViewer: {
    width: "100%",
    height: 380,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  toggleBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#0f172a",
    borderTopWidth: 1,
    borderTopColor: "#1e293b",
  },
  toggleLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleEmoji: {
    fontSize: 15,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#cbd5e1",
  },
  statusBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  statusBannerSuccess: {
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  statusBannerWarning: {
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  statusLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  statusEmoji: {
    fontSize: 24,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#f8fafc",
  },
  statusDesc: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 2,
  },
  confidencePill: {
    backgroundColor: "#10b981",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  confidencePillText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#111827",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 14,
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: "#64748b",
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "900",
  },
  metricSub: {
    fontSize: 10,
    color: "#475569",
    marginTop: 2,
  },
  facesListSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#64748b",
    marginBottom: 10,
  },
  faceCard: {
    backgroundColor: "#111827",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 14,
    marginBottom: 10,
  },
  faceCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  faceBadge: {
    backgroundColor: "#312e81",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  faceBadgeText: {
    color: "#c7d2fe",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  faceConfidenceText: {
    color: "#38bdf8",
    fontSize: 13,
    fontWeight: "800",
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "#1e293b",
    borderRadius: 3,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#6366f1",
    borderRadius: 3,
  },
  coordsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  coordText: {
    fontSize: 10,
    color: "#64748b",
  },
  primaryActionButton: {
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
  primaryActionText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  secondaryActionButton: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  secondaryActionText: {
    color: "#cbd5e1",
    fontSize: 13,
    fontWeight: "700",
  },
});
