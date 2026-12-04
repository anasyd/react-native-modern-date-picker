import React, { useState } from "react";
import {
  Button,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { playPickerHaptic } from "./haptics";
import ModernDatePicker from "@anasyd/react-native-modern-date-picker";

const themes = {
  Light: { preset: "light" },
  Dark: { preset: "dark" },
  Plum: {
    preset: "light",
    palette: { primary: "#faf5ff", secondary: "#3b145c", accent: "#7e22ce" },
  },
};

function atTime(hour, minute = 0) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

const dateFormat = { dateStyle: "medium" };
const timeFormat = { timeStyle: "short", hour12: false };
const dateTimeFormat = { ...dateFormat, timeStyle: "short", hour12: true };

const samples = [
  { title: "Date", format: dateFormat, props: { mode: "date" } },
  {
    title: "Time",
    description: "24-hour clock in five-minute steps.",
    format: timeFormat,
    initialValue: () => atTime(14, 30),
    props: { mode: "time", minuteInterval: 5 },
  },
  {
    title: "Date and time",
    description: "12-hour clock in 15-minute steps.",
    format: dateTimeFormat,
    props: { mode: "datetime", is24Hour: false, minuteInterval: 15 },
  },
  {
    title: "Booking dates",
    description: "Today through the next 30 days.",
    format: dateFormat,
    props: (() => {
      const minDate = new Date();
      const maxDate = new Date(minDate);
      maxDate.setDate(maxDate.getDate() + 30);
      return { minDate, maxDate, defaultValue: minDate };
    })(),
  },
  {
    title: "Birth date",
    description: "Limit eligible ages to 18 through 65.",
    format: dateFormat,
    props: { minAge: 18, maxAge: 65 },
  },
  {
    title: "Business hours",
    description: "09:00–17:00 in 15-minute steps.",
    format: timeFormat,
    initialValue: () => atTime(9),
    props: {
      mode: "time",
      minuteInterval: 15,
      minTime: { hour: 9, minute: 0 },
      maxTime: { hour: 17, minute: 0 },
    },
  },
];

function SelectedValue({ value, format = dateFormat }) {
  return (
    <Text style={styles.detail}>
      {value ? value.toLocaleString(undefined, format) : "No selection"}
    </Text>
  );
}

function PickerDemo({ sample, theme }) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  const [value, setValue] = useState(sample.initialValue ?? null);
  const openPicker = () => {
    setSession((previous) => previous + 1);
    setOpen(true);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{sample.title}</Text>
      {sample.description && <Text style={styles.detail}>{sample.description}</Text>}
      <SelectedValue value={value} format={sample.format} />
      <Button title={`Open ${sample.title.toLowerCase()} picker`} onPress={openPicker} />
      <Modal transparent visible={open} onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <ScrollView contentContainerStyle={styles.modalContainer}>
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              key={session}
              {...sample.props}
              onSelect={() => setOpen(false)}
              value={value}
              onChange={setValue}
              theme={theme}
            />
            <Button title="Cancel" onPress={() => setOpen(false)} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function PresentationDemos({ theme }) {
  const [inlineDate, setInlineDate] = useState(null);
  const [modalDate, setModalDate] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const closeModal = () => setModalOpen(false);

  return (
    <>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Inline calendar</Text>
        <SelectedValue value={inlineDate} />
        <ModernDatePicker
          onHaptic={playPickerHaptic}
          value={inlineDate}
          onChange={setInlineDate}
          theme={theme}
          style={styles.inline}
        />
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Custom modal</Text>
        <SelectedValue value={modalDate} />
        <Button title="Open custom modal" onPress={() => setModalOpen(true)} />
        <Modal
          transparent
          visible={modalOpen}
          animationType="fade"
          onRequestClose={closeModal}
        >
          {modalOpen && (
            <View style={styles.overlay}>
              <ScrollView contentContainerStyle={styles.modalContainer}>
                <View style={styles.modalCard} accessibilityViewIsModal>
                  <Text style={styles.cardTitle} accessibilityRole="header">
                    Choose a delivery date
                  </Text>
                  <ModernDatePicker
                    onHaptic={playPickerHaptic}
                    onSelect={closeModal}
                    value={modalDate}
                    onChange={setModalDate}
                    theme={theme}
                    style={styles.inline}
                  />
                  <Button title="Cancel" onPress={closeModal} />
                </View>
              </ScrollView>
            </View>
          )}
        </Modal>
      </View>
    </>
  );
}

export default function PickerGallery() {
  const [themeName, setThemeName] = useState("Light");
  const theme = themes[themeName];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.gallery}>
      <Text style={styles.title} accessibilityRole="header">
        Modern Date Picker
      </Text>
      <Text style={styles.heading} accessibilityRole="header">
        Picker theme
      </Text>
      <View style={styles.themeOptions}>
        {Object.keys(themes).map((name) => (
          <Pressable
            key={name}
            accessibilityRole="radio"
            accessibilityState={{ checked: name === themeName }}
            onPress={() => setThemeName(name)}
            style={[styles.themeOption, name === themeName && styles.selectedTheme]}
          >
            <Text style={[styles.themeLabel, name === themeName && styles.selectedThemeLabel]}>
              {name}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.heading} accessibilityRole="header">Modes and constraints</Text>
      {samples.map((sample) => <PickerDemo key={sample.title} sample={sample} theme={theme} />)}
      <Text style={styles.heading} accessibilityRole="header">Presentations</Text>
      <PresentationDemos theme={theme} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f1f5f9" },
  gallery: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) + 16 : 68,
    paddingBottom: 40,
    gap: 12,
  },
  title: { fontSize: 30, fontWeight: "700", color: "#0f172a" },
  heading: { fontSize: 18, fontWeight: "700", color: "#0f172a", marginTop: 8 },
  themeOptions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  themeOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  themeLabel: { color: "#1e3a8a", fontSize: 16, fontWeight: "600" },
  selectedTheme: { backgroundColor: "#1e3a8a" },
  selectedThemeLabel: { color: "#fff" },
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
