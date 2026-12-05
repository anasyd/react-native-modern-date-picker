import React, { useState } from "react";
import { registerRootComponent } from "expo";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ScrollView, StatusBar, StyleSheet, Text, View } from "react-native";
import ModernDatePicker from "@anasyd/react-native-modern-date-picker";

import { Button, Choice, demoTheme, PickerModal, styles as galleryStyles } from "./GalleryUI";
import PickerGallery from "./PickerGallery";
import { playPickerHaptic } from "./haptics";

const e2e = process.env.EXPO_PUBLIC_PICKER_E2E === "1";
const demoLocale = e2e ? "en-US" : undefined;
const dateFormat = { month: "short", day: "numeric" };
const timeFormat = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
const timeTheme = {
  preset: "dark",
  palette: { primary: "#122e29", secondary: "#f4fbf7", accent: "#a8e6ca" },
  overrides: { shadows: {} },
};
const timeStyles = {
  selectionBand: { height: 36, borderRadius: 18, backgroundColor: "#285448" },
};

function initialTime() {
  const date = new Date();
  date.setHours(14, 30, 0, 0);
  return date;
}

function App() {
  const [showGallery, setShowGallery] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [isRange, setIsRange] = useState(false);
  const [date, setDate] = useState(() => e2e ? new Date(2026, 0, 15) : new Date());
  const [time, setTime] = useState(initialTime);
  const [range, setRange] = useState({ start: null, end: null });
  const closeTime = () => setTimeOpen(false);
  const formatDate = (day) => day.toLocaleDateString(demoLocale, dateFormat);
  const selection = isRange
    ? [range.start, range.end].filter(Boolean).map(formatDate).join(" – ") || "Select a start date"
    : formatDate(date);

  if (showGallery) {
    return <PickerGallery onBack={() => setShowGallery(false)} />;
  }

  return (
    <ScrollView style={galleryStyles.screen} contentContainerStyle={styles.content} nestedScrollEnabled>
      <View style={styles.hero}>
        <Text style={styles.title} accessibilityRole="header">Date Picker</Text>
        <Text style={styles.subtitle}>Choose a date, a range, or a time.</Text>
        <View style={styles.heroActions}>
          <Button title="Open time wheel" onPress={() => setTimeOpen(true)} variant="primary" />
          <Button title="Browse examples" onPress={() => setShowGallery(true)} />
        </View>
      </View>
      <View style={galleryStyles.card}>
        <View style={styles.calendarHeading}>
          <Text style={galleryStyles.cardTitle} accessibilityRole="header">Calendar</Text>
          <Text style={styles.selection} accessibilityLiveRegion="polite">{selection}</Text>
        </View>
        <View style={galleryStyles.themeOptions} accessibilityRole="radiogroup">
          <Choice label="Single date" checked={!isRange} onPress={() => setIsRange(false)} />
          <Choice label="Date range" checked={isRange} onPress={() => setIsRange(true)} />
        </View>
        <ModernDatePicker
          locale={demoLocale}
          range={isRange}
          value={date}
          rangeValue={range}
          onRangeChange={setRange}
          onChange={setDate}
          onHaptic={playPickerHaptic}
          theme={demoTheme}
          maxBodyHeight={300}
          style={styles.picker}
        />
      </View>
      <View style={[galleryStyles.card, styles.timeSummary]}>
        <View>
          <Text style={galleryStyles.detail}>Selected time</Text>
          <Text style={styles.time} accessibilityLiveRegion="polite">
            {time.toLocaleTimeString(demoLocale, timeFormat)}
          </Text>
        </View>
        <Button title="Change time" onPress={() => setTimeOpen(true)} />
      </View>
      <PickerModal open={timeOpen} close={closeTime}>
        <ModernDatePicker
          locale={demoLocale}
          mode="time"
          value={time}
          onChange={setTime}
          onSelect={closeTime}
          onHaptic={playPickerHaptic}
          theme={timeTheme}
          maxBodyHeight={220}
          styleSlots={timeStyles}
          style={styles.picker}
        />
      </PickerModal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: "100%",
    maxWidth: 580,
    alignSelf: "center",
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 28,
    gap: 14,
  },
  hero: { backgroundColor: "#122e29", borderRadius: 24, padding: 20, gap: 8 },
  title: { color: "#f4fbf7", fontSize: 38, fontWeight: "700", letterSpacing: -1.4 },
  subtitle: { color: "#c7ded4", fontSize: 15, lineHeight: 21 },
  heroActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 8 },
  calendarHeading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  selection: { color: "#206653", fontSize: 15, fontWeight: "600", alignSelf: "center" },
  picker: { alignSelf: "center", maxWidth: "100%" },
  timeSummary: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" },
  time: { color: "#142b26", fontSize: 28, fontWeight: "700", fontVariant: ["tabular-nums"] },
});

function Root() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={galleryStyles.screen}>
        <App />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

registerRootComponent(Root);
