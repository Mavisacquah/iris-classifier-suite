import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { DetectedFace } from "../types/detection";

interface BoundingBoxOverlayProps {
  faces: DetectedFace[];
  originalWidth: number;
  originalHeight: number;
  containerWidth: number;
  containerHeight: number;
  visible?: boolean;
}

// Color palette for multiple face bounding boxes
const BOX_COLORS = [
  { border: "#8b5cf6", bg: "rgba(139, 92, 246, 0.15)", tag: "#7c3aed" }, // Violet
  { border: "#06b6d4", bg: "rgba(6, 182, 212, 0.15)", tag: "#0891b2" },   // Cyan
  { border: "#ec4899", bg: "rgba(236, 72, 153, 0.15)", tag: "#db2777" },  // Pink
  { border: "#10b981", bg: "rgba(16, 185, 129, 0.15)", tag: "#059669" },  // Emerald
  { border: "#f59e0b", bg: "rgba(245, 158, 11, 0.15)", tag: "#d97706" },  // Amber
  { border: "#3b82f6", bg: "rgba(59, 130, 246, 0.15)", tag: "#2563eb" },  // Blue
];

export const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({
  faces,
  originalWidth,
  originalHeight,
  containerWidth,
  containerHeight,
  visible = true,
}) => {
  if (!visible || !faces || faces.length === 0) {
    return null;
  }

  if (
    originalWidth <= 0 ||
    originalHeight <= 0 ||
    containerWidth <= 0 ||
    containerHeight <= 0
  ) {
    return null;
  }

  // Calculate aspect ratio containment (resizeMode="contain")
  const scale = Math.min(
    containerWidth / originalWidth,
    containerHeight / originalHeight
  );

  const renderedWidth = originalWidth * scale;
  const renderedHeight = originalHeight * scale;

  // Center offsets inside container
  const offsetX = (containerWidth - renderedWidth) / 2;
  const offsetY = (containerHeight - renderedHeight) / 2;

  return (
    <View
      style={[
        StyleSheet.absoluteFillObject,
        { pointerEvents: "none" },
      ]}
    >
      {faces.map((face, index) => {
        const color = BOX_COLORS[index % BOX_COLORS.length];

        // Use normalized coordinates for maximum stability, or pixel coordinates
        let left: number;
        let top: number;
        let width: number;
        let height: number;

        if (face.box_normalized && face.box_normalized.width > 0) {
          left = offsetX + face.box_normalized.x1 * renderedWidth;
          top = offsetY + face.box_normalized.y1 * renderedHeight;
          width = face.box_normalized.width * renderedWidth;
          height = face.box_normalized.height * renderedHeight;
        } else {
          left = offsetX + face.box.x1 * scale;
          top = offsetY + face.box.y1 * scale;
          width = face.box.width * scale;
          height = face.box.height * scale;
        }

        // Clamp to rendered bounds
        width = Math.max(width, 16);
        height = Math.max(height, 16);

        return (
          <View
            key={`face-box-${face.id || index}`}
            style={[
              styles.box,
              {
                left,
                top,
                width,
                height,
                borderColor: color.border,
                backgroundColor: color.bg,
              },
            ]}
          >
            {/* Corner bracket accents (AI HUD styling) */}
            <View style={[styles.corner, styles.cornerTL, { borderColor: color.border }]} />
            <View style={[styles.corner, styles.cornerTR, { borderColor: color.border }]} />
            <View style={[styles.corner, styles.cornerBL, { borderColor: color.border }]} />
            <View style={[styles.corner, styles.cornerBR, { borderColor: color.border }]} />

            {/* Confidence & ID Tag */}
            <View style={[styles.tag, { backgroundColor: color.tag }]}>
              <Text style={styles.tagText}>
                #{face.id} Face {face.confidence_percent}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    position: "absolute",
    borderWidth: 2,
    borderRadius: 6,
  },
  tag: {
    position: "absolute",
    top: -24,
    left: -2,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
  },
  tagText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  // Corner accents
  corner: {
    position: "absolute",
    width: 10,
    height: 10,
  },
  cornerTL: {
    top: -2,
    left: -2,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },
  cornerTR: {
    top: -2,
    right: -2,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },
  cornerBL: {
    bottom: -2,
    left: -2,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },
  cornerBR: {
    bottom: -2,
    right: -2,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },
});
