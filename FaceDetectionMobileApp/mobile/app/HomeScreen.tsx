import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface HomeScreenProps {
  onStartDetection: () => void;
  onViewHistory: () => void;
  onOpenSettings: () => void;
  backendOnline: boolean;
  historyCount: number;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartDetection,
  onViewHistory,
  onOpenSettings,
  backendOnline,
  historyCount,
}) => {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* Top Header Badge */}
      <View style={styles.topBar}>
        <View style={styles.brandPill}>
          <Text style={styles.brandPillIcon}>⚡</Text>
          <Text style={styles.brandPillText}>MAVIS2 DATASET · MODEL-3</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.statusPill,
            backendOnline ? styles.statusOnline : styles.statusOffline,
          ]}
          onPress={onOpenSettings}
        >
          <View
            style={[
              styles.statusDot,
              { backgroundColor: backendOnline ? "#10b981" : "#f59e0b" },
            ]}
          />
          <Text style={styles.statusText}>
            {backendOnline ? "API Ready" : "Check URL"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Hero Header */}
      <View style={styles.heroSection}>
        <View style={styles.heroIconBox}>
          <Text style={styles.heroEmoji}>👤</Text>
          <View style={styles.scannerRing} />
        </View>

        <Text style={styles.appTitle}>
          FaceDetect <Text style={styles.highlightText}>AI</Text>
        </Text>
        <Text style={styles.subtitle}>
          Face & person verification powered by Ultralytics YOLO model-3 trained on the Mavis2 dataset (mAP50: 95.8%).
        </Text>
      </View>

      {/* Feature Highlights Grid */}
      <View style={styles.featureGrid}>
        <View style={styles.featureCard}>
          <Text style={styles.featureEmoji}>🎯</Text>
          <Text style={styles.featureTitle}>Bounding Boxes</Text>
          <Text style={styles.featureDesc}>
            Accurate coordinate mapping scaled to your screen.
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureEmoji}>📊</Text>
          <Text style={styles.featureTitle}>Confidence</Text>
          <Text style={styles.featureDesc}>
            Real-time percentage accuracy for each detected face.
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureEmoji}>📸</Text>
          <Text style={styles.featureTitle}>Camera & Gallery</Text>
          <Text style={styles.featureDesc}>
            Instant capture or upload from your device gallery.
          </Text>
        </View>

        <View style={styles.featureCard}>
          <Text style={styles.featureEmoji}>💾</Text>
          <Text style={styles.featureTitle}>Local History</Text>
          <Text style={styles.featureDesc}>
            Offline session records saved locally on device.
          </Text>
        </View>
      </View>

      {/* Primary Call to Action */}
      <TouchableOpacity
        style={styles.primaryButton}
        onPress={onStartDetection}
        activeOpacity={0.88}
      >
        <View style={styles.buttonContent}>
          <Text style={styles.primaryButtonText}>Start Face Detection</Text>
          <Text style={styles.primaryButtonArrow}>→</Text>
        </View>
      </TouchableOpacity>

      {/* Secondary History Button */}
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={onViewHistory}
        activeOpacity={0.85}
      >
        <Text style={styles.secondaryButtonText}>
          View History ({historyCount} session{historyCount === 1 ? "" : "s"})
        </Text>
      </TouchableOpacity>

      {/* Footer Info */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          SECURE PROXY · ZERO STORED IMAGES ON SERVER · MODEL-3
        </Text>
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
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },
  brandPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1e1b4b",
    borderWidth: 1,
    borderColor: "#312e81",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  brandPillIcon: {
    fontSize: 12,
  },
  brandPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#a5b4fc",
    letterSpacing: 1.2,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusOnline: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "rgba(16, 185, 129, 0.4)",
  },
  statusOffline: {
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderColor: "rgba(245, 158, 11, 0.4)",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#cbd5e1",
  },
  heroSection: {
    alignItems: "center",
    marginBottom: 32,
  },
  heroIconBox: {
    width: 96,
    height: 96,
    borderRadius: 32,
    backgroundColor: "#1e1b4b",
    borderWidth: 2,
    borderColor: "#4338ca",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 8,
  },
  heroEmoji: {
    fontSize: 44,
  },
  scannerRing: {
    position: "absolute",
    width: 110,
    height: 110,
    borderRadius: 38,
    borderWidth: 1.5,
    borderColor: "rgba(99, 102, 241, 0.3)",
    borderStyle: "dashed",
  },
  appTitle: {
    fontSize: 34,
    fontWeight: "900",
    color: "#f8fafc",
    letterSpacing: -1,
    textAlign: "center",
  },
  highlightText: {
    color: "#818cf8",
  },
  subtitle: {
    fontSize: 14,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 22,
    marginTop: 8,
    maxWidth: 320,
  },
  featureGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 32,
  },
  featureCard: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: "#111827",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 16,
  },
  featureEmoji: {
    fontSize: 22,
    marginBottom: 8,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#f1f5f9",
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 11,
    color: "#64748b",
    lineHeight: 16,
  },
  primaryButton: {
    backgroundColor: "#6366f1",
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: "center",
    shadowColor: "#6366f1",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 6,
    marginBottom: 12,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  primaryButtonArrow: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "900",
  },
  secondaryButton: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  secondaryButtonText: {
    color: "#cbd5e1",
    fontSize: 14,
    fontWeight: "700",
  },
  footer: {
    marginTop: 36,
    alignItems: "center",
  },
  footerText: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#475569",
  },
});
