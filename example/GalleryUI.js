import React from "react";
import { Button, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function Choice({ label, language, checked, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLanguage={language}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={[styles.themeOption, checked && styles.selectedTheme]}
    >
      <Text style={[styles.themeLabel, checked && styles.selectedThemeLabel]}>{label}</Text>
    </Pressable>
  );
}

export function SelectedValue({ value, format = { dateStyle: "medium" }, locale }) {
  return (
    <Text style={styles.detail} accessibilityLiveRegion="polite" accessibilityLanguage={value ? locale : undefined}>
      {value ? value.toLocaleString(locale, format) : "No selection"}
    </Text>
  );
}

export function PickerModal({ open, close, title, closeLabel = "Cancel", children }) {
  return (
    <Modal transparent visible={open} onRequestClose={close}>
      {open && (
        <SafeAreaView style={styles.overlay}>
          <ScrollView contentContainerStyle={styles.modalContainer} nestedScrollEnabled>
            <View style={styles.modalCard} accessibilityViewIsModal>
              <Text style={styles.cardTitle} accessibilityRole="header">{title}</Text>
              {children}
              <Button title={closeLabel} onPress={close} />
            </View>
          </ScrollView>
        </SafeAreaView>
      )}
    </Modal>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  gallery: {
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
    gap: 12,
  },
  toolbar: { paddingHorizontal: 12, backgroundColor: "#f1f5f9", alignItems: "flex-start" },
  title: { fontSize: 30, fontWeight: "700", color: "#0f172a" },
  heading: { fontSize: 18, fontWeight: "700", color: "#0f172a", marginTop: 8 },
  themeOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  themeOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  themeLabel: { color: "#1e3a8a", fontSize: 16, fontWeight: "600" },
  selectedTheme: { backgroundColor: "#1e3a8a" },
  selectedThemeLabel: { color: "#fff" },
  comparison: { gap: 16 },
  comparisonWide: { flexDirection: "row" },
  comparisonControl: { gap: 8 },
  equalColumn: { flex: 1 },
  nativeSpinner: { width: "100%", height: 216 },
  sampleGroup: { gap: 12 },
  sampleRow: { flexDirection: "row" },
  card: { padding: 12, gap: 8, backgroundColor: "#fff", borderRadius: 12 },
  cardTitle: { fontSize: 17, fontWeight: "600", color: "#0f172a" },
  detail: { fontSize: 14, color: "#475569" },
  inline: { borderRadius: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: "#94a3b8" },
  overlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.7)" },
  modalContainer: { flexGrow: 1, justifyContent: "center", padding: 16 },
  modalCard: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
});
