import React, { useState } from "react";
import { registerRootComponent } from "expo";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Platform, ScrollView, StatusBar, Switch, StyleSheet, Text, View } from "react-native";
import ModernDatePicker from "./GlassPicker";

import { Button, Choice, AppearanceContext, PickerModal, useStyles } from "./GalleryUI";
import PickerGallery from "./PickerGallery";
import { playPickerHaptic } from "./haptics";

const e2e = process.env.EXPO_PUBLIC_PICKER_E2E === "1";
const demoLocale = e2e ? "en-US" : undefined;
const dateFormat = { month: "short", day: "numeric" };
const timeFormat = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
function initialTime() {
  const date = new Date();
  date.setHours(14, 30, 0, 0);
  return date;
}

function App({ dark, setDark, glass, setGlass }) {
  const galleryStyles = useStyles();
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

  return (
    <SafeAreaView style={galleryStyles.screen}>
      <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      <ScrollView style={galleryStyles.screen} contentContainerStyle={galleryStyles.gallery} nestedScrollEnabled>
        <Text style={galleryStyles.title} accessibilityRole="header">Date Picker</Text>
        <View style={styles.settings}>
          <View style={styles.setting}>
            <Text style={[galleryStyles.detail, styles.settingLabel]}>{dark ? "Dark" : "Light"}</Text>
            <Switch style={styles.switch} accessibilityLabel="Dark mode" value={dark} onValueChange={setDark} />
          </View>
          <View style={styles.setting}>
            <Text style={[galleryStyles.detail, styles.settingLabel]}>{glass ? "Glass" : "Solid"}</Text>
            <Switch style={styles.switch} accessibilityLabel="Glass material" value={glass} onValueChange={setGlass} />
          </View>
        </View>
        <View style={[galleryStyles.card, styles.timeSummary]}>
          <View>
            <Text style={galleryStyles.detail}>Selected time</Text>
            <Text style={galleryStyles.cardTitle} accessibilityLiveRegion="polite">
              {time.toLocaleTimeString(demoLocale, timeFormat)}
            </Text>
          </View>
          <Button title="Change time" onPress={() => setTimeOpen(true)} />
        </View>
        <View style={galleryStyles.card}>
          <View style={styles.calendarHeading}>
            <Text style={galleryStyles.cardTitle} accessibilityRole="header">Calendar</Text>
            <Text style={galleryStyles.detail} accessibilityLiveRegion="polite">{selection}</Text>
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
            maxBodyHeight={300}
            style={styles.picker}
          />
        </View>
        <PickerModal open={timeOpen} close={closeTime}>
          <ModernDatePicker
            locale={demoLocale}
            mode="time"
            loopTimeWheels
            value={time}
            onChange={setTime}
            onSelect={closeTime}
            onHaptic={playPickerHaptic}
            style={styles.picker}
          />
        </PickerModal>
        <PickerGallery />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  settings: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 16 },
  // On iOS 26 the visible UISwitch track sits 8 points above its layout center.
  switch: Platform.OS === "ios" && parseInt(String(Platform.Version), 10) >= 26
    ? { height: 28, transform: [{ translateY: 8 }] }
    : undefined,
  settingLabel: { textAlignVertical: "center", includeFontPadding: false },
  setting: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  calendarHeading: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  picker: { alignSelf: "center", maxWidth: "100%" },
  timeSummary: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" },
});

function Root() {
  const [dark, setDark] = useState(false);
  const [glass, setGlass] = useState(true);
  return (
    <SafeAreaProvider>
      <AppearanceContext.Provider value={{ dark, glass }}>
        <App dark={dark} setDark={setDark} glass={glass} setGlass={setGlass} />
      </AppearanceContext.Provider>
    </SafeAreaProvider>
  );
}

registerRootComponent(Root);
