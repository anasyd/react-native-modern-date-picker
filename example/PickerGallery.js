import React, { useState } from "react";
import {
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { playPickerHaptic } from "./haptics";
import ModernDatePicker from "@anasyd/react-native-modern-date-picker";

import GlassPicker from "./GlassPicker";
import { AppointmentForm, LocalizedCalendar, NativeComparison } from "./GalleryScenarios";
import { Button, Choice, demoTheme, PickerModal, SelectedValue, styles } from "./GalleryUI";

const themes = {
  Light: demoTheme,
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

function PickerDemo({ sample, theme, wide }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(sample.initialValue ?? sample.props.defaultValue ?? null);
  const close = () => setOpen(false);

  return (
    <View style={[styles.card, wide && styles.equalColumn]}>
      <Text style={styles.cardTitle} accessibilityRole="header">{sample.title}</Text>
      {sample.description && <Text style={styles.detail}>{sample.description}</Text>}
      <SelectedValue value={value} format={sample.format} />
      <Button title={`Open ${sample.title.toLowerCase()} picker`} onPress={() => setOpen(true)} />
      <PickerModal open={open} close={close} title={sample.title}>
        <ModernDatePicker
          onHaptic={playPickerHaptic}
          {...sample.props}
          onSelect={close}
          value={value}
          onChange={setValue}
          theme={theme}
        />
      </PickerModal>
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
        <PickerModal open={modalOpen} close={closeModal} title="Choose a delivery date">
          <ModernDatePicker
            onHaptic={playPickerHaptic}
            onSelect={closeModal}
            value={modalDate}
            onChange={setModalDate}
            theme={theme}
            style={styles.inline}
          />
        </PickerModal>
      </View>
    </>
  );
}

export default function PickerGallery({ onBack }) {
  const [themeName, setThemeName] = useState("Light");
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 760 * fontScale;
  const theme = themes[themeName];

  return (
    <>
      <View style={styles.toolbar}>
        <Button title="‹ Back to demo" onPress={onBack} variant="quiet" />
      </View>
      <ScrollView style={styles.screen} contentContainerStyle={styles.gallery} nestedScrollEnabled>
        <Text style={styles.title} accessibilityRole="header">Picker gallery</Text>
        <Text style={styles.heading} accessibilityRole="header">Picker theme</Text>
        <View style={styles.themeOptions}>
          {Object.keys(themes).map((name) => (
            <Choice key={name} label={name} checked={name === themeName} onPress={() => setThemeName(name)} />
          ))}
        </View>
        <GlassPicker />
        <AppointmentForm theme={theme} />
        <LocalizedCalendar theme={theme} />
        <NativeComparison theme={theme} wide={wide} />
        <Text style={styles.heading} accessibilityRole="header">Modes and constraints</Text>
        {[0, 2, 4].map((index) => (
          <View key={samples[index].title} style={[styles.sampleGroup, wide && styles.sampleRow]}>
            {samples.slice(index, index + 2).map((sample) => (
              <PickerDemo key={sample.title} sample={sample} theme={theme} wide={wide} />
            ))}
          </View>
        ))}
        <Text style={styles.heading} accessibilityRole="header">Presentations</Text>
        <PresentationDemos theme={theme} />
      </ScrollView>
    </>
  );
}
