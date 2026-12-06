import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const darkCardColor = "#1c2924";

export const demoTheme = {
  preset: "light",
  palette: { primary: "#ffffff", secondary: "#142b26", accent: "#206653" },
  overrides: { shadows: {} },
};

export function Button({ title, onPress, disabled = false, variant = "secondary" }) {
  const styles = useStyles();
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.primaryButton,
        variant === "quiet" && styles.quietButton,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text style={[styles.buttonLabel, primary && styles.primaryButtonLabel]}>{title}</Text>
    </Pressable>
  );
}

export function Choice({ label, language, checked, onPress }) {
  const styles = useStyles();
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
  const styles = useStyles();
  return (
    <Text style={styles.detail} accessibilityLiveRegion="polite" accessibilityLanguage={value ? locale : undefined}>
      {value ? value.toLocaleString(locale, format) : "No selection"}
    </Text>
  );
}

export function PickerModal({ open, close, title, closeLabel = "Cancel", children }) {
  const styles = useStyles();
  return (
    <Modal transparent visible={open} onRequestClose={close}>
      {open && (
        <SafeAreaView style={styles.overlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalCard} accessibilityViewIsModal>
              {title && <Text style={styles.cardTitle} accessibilityRole="header">{title}</Text>}
              {children}
              <Button title={closeLabel} onPress={close} variant="quiet" />
            </View>
          </View>
        </SafeAreaView>
      )}
    </Modal>
  );
}

const lightStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f6f3" },
  gallery: {
    width: "100%",
    maxWidth: 960,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 40,
    gap: 16,
  },
  toolbar: { paddingHorizontal: 16, backgroundColor: "#f2f6f3", alignItems: "flex-start" },
  title: { fontSize: 34, letterSpacing: -1.2, fontWeight: "700", color: "#142b26" },
  heading: { fontSize: 18, fontWeight: "700", color: "#142b26", marginTop: 8 },
  button: {
    minHeight: 46, alignItems: "center", justifyContent: "center",
    paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14, backgroundColor: "#e5eee9",
  },
  primaryButton: { backgroundColor: "#206653" },
  quietButton: { backgroundColor: "transparent" },
  buttonPressed: { opacity: 0.72 },
  buttonDisabled: { opacity: 0.45 },
  buttonLabel: { color: "#1b5142", fontSize: 15, fontWeight: "600", textAlign: "center" },
  primaryButtonLabel: { color: "#fff" },
  themeOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  themeOption: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: "#edf3ef",
  },
  themeLabel: { color: "#1b5142", fontSize: 15, fontWeight: "600" },
  selectedTheme: { backgroundColor: "#206653" },
  selectedThemeLabel: { color: "#fff" },
  comparison: { gap: 16 },
  comparisonWide: { flexDirection: "row" },
  comparisonControl: { gap: 8 },
  equalColumn: { flex: 1 },
  nativeSpinner: { width: "100%", height: 216 },
  sampleGroup: { gap: 12 },
  sampleRow: { flexDirection: "row" },
  card: { padding: 16, gap: 12, backgroundColor: "#fff", borderRadius: 20 },
  cardTitle: { fontSize: 19, fontWeight: "700", color: "#142b26" },
  detail: { fontSize: 15, lineHeight: 21, color: "#4f655d" },
  inline: { borderWidth: StyleSheet.hairlineWidth, borderColor: "#c1d2c9" },
  overlay: { flex: 1, backgroundColor: "rgba(11,31,27,0.64)" },
  modalContainer: { flexGrow: 1, justifyContent: "center", padding: 16 },
  modalCard: {
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    gap: 12,
    padding: 16,
    borderRadius: 24,
    backgroundColor: "#fff",
  },
});


const darkStyles = {
  ...lightStyles,
  ...Object.fromEntries(Object.entries({
    screen: { backgroundColor: "#101815" },
    card: { backgroundColor: darkCardColor },
    modalCard: { backgroundColor: darkCardColor },
    title: { color: "#eff8f2" },
    heading: { color: "#eff8f2" },
    cardTitle: { color: "#eff8f2" },
    detail: { color: "#bfd0c6" },
    button: { backgroundColor: "#31453b" },
    themeOption: {
    alignItems: "center",
    justifyContent: "center", backgroundColor: "#31453b" },
    buttonLabel: { color: "#d9eee0" },
    themeLabel: { color: "#d9eee0" },
  }).map(([key, override]) => [key, StyleSheet.compose(lightStyles[key], override)])),
};

export const AppearanceContext = React.createContext({ dark: false, glass: false });
export function useStyles() {
  return React.useContext(AppearanceContext).dark ? darkStyles : lightStyles;
}
