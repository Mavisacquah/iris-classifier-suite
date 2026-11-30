import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  checkBackendHealth,
  getActiveBackendUrl,
  getDefaultBackendUrl,
} from "../services/api";
import { saveStoredBackendUrl } from "../services/storage";

interface BackendConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: (newUrl: string) => void;
}

export const BackendConfigModal: React.FC<BackendConfigModalProps> = ({
  visible,
  onClose,
  onSaved,
}) => {
  const [url, setUrl] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    tested: boolean;
    online: boolean;
    message: string;
    ultralyticsConfigured?: boolean;
  } | null>(null);

  useEffect(() => {
    if (visible) {
      getActiveBackendUrl().then(setUrl);
      setTestResult(null);
    }
  }, [visible]);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Temporarily save to test
      await saveStoredBackendUrl(url);
      const res = await checkBackendHealth();
      if (res.online) {
        const isUltraConfigured = res.health?.ultralytics.configured ?? false;
        setTestResult({
          tested: true,
          online: true,
          message: isUltraConfigured
            ? "Connected to FastAPI & Ultralytics model-3 is READY!"
            : "Connected to FastAPI, but Ultralytics API key/endpoint are still placeholders in backend/.env.",
          ultralyticsConfigured: isUltraConfigured,
        });
      } else {
        setTestResult({
          tested: true,
          online: false,
          message: res.error || "Could not reach backend server at this address.",
        });
      }
    } catch (err: any) {
      setTestResult({
        tested: true,
        online: false,
        message: err.message || "Failed to reach backend.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    await saveStoredBackendUrl(url);
    onSaved(url);
    onClose();
  };

  const handleResetDefault = () => {
    const defaultUrl = getDefaultBackendUrl();
    setUrl(defaultUrl);
    setTestResult(null);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Backend Connection</Text>
          <Text style={styles.description}>
            Configure the URL of your FastAPI backend service running the Ultralytics model proxy.
          </Text>

          <Text style={styles.label}>BACKEND API URL</Text>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={(text) => {
              setUrl(text);
              setTestResult(null);
            }}
            placeholder="http://localhost:8000"
            placeholderTextColor="#64748b"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {/* Quick presets */}
          <Text style={styles.presetLabel}>Quick Presets:</Text>
          <View style={styles.presetRow}>
            <TouchableOpacity
              style={styles.presetButton}
              onPress={() => setUrl("http://10.212.4.214:8000")}
            >
              <Text style={styles.presetText}>Wi-Fi (Phone)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.presetButton}
              onPress={() => setUrl("http://localhost:8000")}
            >
              <Text style={styles.presetText}>Localhost</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.presetButton}
              onPress={() => setUrl("http://10.0.2.2:8000")}
            >
              <Text style={styles.presetText}>10.0.2.2</Text>
            </TouchableOpacity>
          </View>

          {/* Test Status Banner */}
          {testResult && (
            <View
              style={[
                styles.resultBanner,
                testResult.online ? styles.bannerSuccess : styles.bannerError,
              ]}
            >
              <Text
                style={[
                  styles.resultTitle,
                  testResult.online ? styles.textSuccess : styles.textError,
                ]}
              >
                {testResult.online ? "✓ Connection Successful" : "✗ Connection Failed"}
              </Text>
              <Text style={styles.resultDesc}>{testResult.message}</Text>
            </View>
          )}

          {/* Action buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.testButton}
              onPress={handleTestConnection}
              disabled={testing || !url}
            >
              {testing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.testButtonText}>Test Connection</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>Save & Apply</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(10, 15, 29, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: "#0f172a",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: "#f8fafc",
    letterSpacing: -0.5,
  },
  description: {
    fontSize: 12,
    color: "#94a3b8",
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 16,
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: "#818cf8",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#1e293b",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    color: "#f8fafc",
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },
  presetLabel: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 12,
    marginBottom: 6,
    fontWeight: "600",
  },
  presetRow: {
    flexDirection: "row",
    gap: 8,
  },
  presetButton: {
    backgroundColor: "#1e1b4b",
    borderWidth: 1,
    borderColor: "#312e81",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  presetText: {
    fontSize: 11,
    color: "#a5b4fc",
    fontWeight: "600",
  },
  resultBanner: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "#10b981",
  },
  bannerError: {
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderColor: "#ef4444",
  },
  resultTitle: {
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 2,
  },
  textSuccess: {
    color: "#10b981",
  },
  textError: {
    color: "#ef4444",
  },
  resultDesc: {
    fontSize: 11,
    color: "#cbd5e1",
    lineHeight: 16,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  testButton: {
    flex: 1,
    backgroundColor: "#334155",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  testButtonText: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "700",
  },
  saveButton: {
    flex: 1.2,
    backgroundColor: "#6366f1",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  closeButton: {
    marginTop: 12,
    alignItems: "center",
    paddingVertical: 6,
  },
  closeText: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
});
