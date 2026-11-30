import React from "react";
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { DetectionHistoryItem } from "../types/detection";

interface HistoryScreenProps {
  history: DetectionHistoryItem[];
  onSelectSession: (item: DetectionHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onBack: () => void;
  onStartNew: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  onSelectSession,
  onDeleteItem,
  onClearAll,
  onBack,
  onStartNew,
}) => {
  const handleConfirmClearAll = () => {
    Alert.alert(
      "Clear History",
      "Are you sure you want to remove all saved face detection sessions from this device?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Clear All", style: "destructive", onPress: onClearAll },
      ]
    );
  };

  const formatTimestamp = (ts: number): string => {
    const date = new Date(ts);
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detection History</Text>
        {history.length > 0 ? (
          <TouchableOpacity style={styles.clearBtn} onPress={handleConfirmClearAll}>
            <Text style={styles.clearBtnText}>Clear</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 50 }} />
        )}
      </View>

      {history.length === 0 ? (
        /* Empty State */
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconBox}>
            <Text style={styles.emptyEmoji}>📂</Text>
          </View>
          <Text style={styles.emptyTitle}>No Detection History</Text>
          <Text style={styles.emptySubtitle}>
            Photos you analyze with FaceDetect AI are automatically saved here locally on your device.
          </Text>
          <TouchableOpacity style={styles.startBtn} onPress={onStartNew}>
            <Text style={styles.startBtnText}>Start New Detection</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* History Items List */
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const faceCount = item.result.faces_detected ?? item.result.faces?.length ?? 0;
            const hasFaces = faceCount > 0;
            const topConfidence = hasFaces
              ? item.result.faces[0]?.confidence_percent || "N/A"
              : "0%";

            return (
              <TouchableOpacity
                style={styles.historyCard}
                onPress={() => onSelectSession(item)}
                activeOpacity={0.85}
              >
                {/* Thumbnail */}
                <Image
                  source={{ uri: item.imageUri }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />

                {/* Info Column */}
                <View style={styles.cardInfo}>
                  <View style={styles.badgeRow}>
                    <View
                      style={[
                        styles.faceCountBadge,
                        hasFaces ? styles.badgeSuccess : styles.badgeNone,
                      ]}
                    >
                      <Text
                        style={[
                          styles.faceCountBadgeText,
                          hasFaces ? styles.textSuccess : styles.textNone,
                        ]}
                      >
                        {faceCount} Face{faceCount === 1 ? "" : "s"}
                      </Text>
                    </View>
                    <Text style={styles.timestampText}>
                      {formatTimestamp(item.timestamp)}
                    </Text>
                  </View>

                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {item.result.image?.filename || "Capture"}
                  </Text>

                  <Text style={styles.subDetail}>
                    Top Confidence: {topConfidence} · {item.result.model_name || "model-3"}
                  </Text>
                </View>

                {/* Delete button */}
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => onDeleteItem(item.id)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text style={styles.deleteIcon}>✕</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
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
  clearBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "rgba(239, 68, 68, 0.15)",
  },
  clearBtnText: {
    color: "#f87171",
    fontSize: 12,
    fontWeight: "700",
  },
  listContent: {
    paddingBottom: 40,
    gap: 12,
  },
  historyCard: {
    flexDirection: "row",
    backgroundColor: "#111827",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 12,
    alignItems: "center",
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: "#020617",
  },
  cardInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  faceCountBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeSuccess: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
  },
  badgeNone: {
    backgroundColor: "rgba(100, 116, 139, 0.15)",
  },
  faceCountBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  textSuccess: {
    color: "#10b981",
  },
  textNone: {
    color: "#94a3b8",
  },
  timestampText: {
    fontSize: 11,
    color: "#64748b",
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#f1f5f9",
  },
  subDetail: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  deleteButton: {
    padding: 8,
  },
  deleteIcon: {
    fontSize: 14,
    color: "#64748b",
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    paddingBottom: 60,
  },
  emptyIconBox: {
    width: 80,
    height: 80,
    borderRadius: 28,
    backgroundColor: "#1e1b4b",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#312e81",
  },
  emptyEmoji: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#f8fafc",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  startBtn: {
    backgroundColor: "#6366f1",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  startBtnText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
});
