import React, { useState } from "react";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, Text, View } from "react-native";
import ModernDatePicker from "./GlassPicker";
import { playPickerHaptic } from "./haptics";
import { AppearanceContext, Button, Choice, PickerModal, SelectedValue, useStyles } from "./GalleryUI";

const dateFormat = { dateStyle: "full", calendar: "gregory" };
const appointmentFormat = {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};
const minTime = { hour: 9, minute: 0 };
const maxTime = { hour: 17, minute: 0 };

function daysFromToday(days) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

const locales = [
  { tag: "en-US", label: "English (US)" },
  { tag: "fr-FR", label: "Français" },
  { tag: "ar-EG", label: "العربية" },
];

export function LocalizedCalendar() {
  const styles = useStyles();
  const [locale, setLocale] = useState("en-US");
  const [date, setDate] = useState(() => daysFromToday(0));

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">Localized calendar</Text>
      <Text style={styles.detail}>
        Switch locales to see weekday order, localized dates, and the right-to-left Arabic layout.
      </Text>
      <View style={styles.themeOptions}>
        {locales.map(({ tag, label }) => (
          <Choice
            key={tag}
            label={label}
            language={tag}
            checked={locale === tag}
            onPress={() => setLocale(tag)}
          />
        ))}
      </View>
      <SelectedValue value={date} format={dateFormat} locale={locale} />
      <ModernDatePicker
        locale={locale}
        value={date}
        onChange={setDate}
        onHaptic={playPickerHaptic}

        style={styles.inline}
      />
    </View>
  );
}

export function AppointmentForm() {
  const styles = useStyles();
  const [appointment, setAppointment] = useState(null);
  const [editing, setEditing] = useState(false);
  const [bounds] = useState(() => ({
    minDate: daysFromToday(1),
    maxDate: daysFromToday(14),
  }));
  const firstSlot = new Date(bounds.minDate);
  firstSlot.setHours(minTime.hour, minTime.minute);
  const close = () => setEditing(false);
  const select = (date) => {
    setAppointment(date);
    close();
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">Appointment form</Text>
      <Text style={styles.detail}>
        Book 1–14 days ahead between 09:00 and 17:00, in 15-minute steps.
      </Text>
      <SelectedValue value={appointment} format={appointmentFormat} />
      <View style={styles.themeOptions}>
        <Button
          title={appointment ? "Edit appointment" : "Choose appointment"}
          onPress={() => setEditing(true)}
        />
        <Button
          title="Use first slot"
          onPress={() => setAppointment(firstSlot)}
        />
        <Button title="Clear appointment" disabled={!appointment} onPress={() => setAppointment(null)} />
      </View>
      <PickerModal open={editing} close={close} title="Choose an appointment">
        <Text style={styles.detail}>
          Select a date. With VoiceOver or TalkBack, use the Hours and Minutes adjustable controls, then activate Done.
        </Text>
        <ModernDatePicker
          mode="datetime"
          value={appointment ?? firstSlot}
          onChange={select}
          onHaptic={playPickerHaptic}
          {...bounds}
          minTime={minTime}
          maxTime={maxTime}
          minuteInterval={15}

          style={styles.inline}
        />
      </PickerModal>
    </View>
  );
}

export function NativeComparison({ wide }) {
  const { dark } = React.useContext(AppearanceContext);
  const styles = useStyles();
  const [date, setDate] = useState(() => daysFromToday(0));
  const [open, setOpen] = useState(false);
  const [bounds] = useState(() => ({
    minimumDate: daysFromToday(0),
    maximumDate: daysFromToday(30),
  }));
  const close = () => setOpen(false);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">Modern and native date pickers</Text>
      <Text style={styles.detail}>Both controls update the same date and allow booking up to 30 days ahead.</Text>
      <SelectedValue value={date} format={dateFormat} />
      <View style={[styles.comparison, wide && styles.comparisonWide]}>
        <View style={[styles.comparisonControl, wide && styles.equalColumn]}>
          <Text style={styles.cardTitle}>Modern Date Picker</Text>
          <ModernDatePicker
            value={date}
            onChange={setDate}
            minDate={bounds.minimumDate}
            maxDate={bounds.maximumDate}
            onHaptic={playPickerHaptic}

            style={styles.inline}
          />
        </View>
        <View style={[styles.comparisonControl, wide && styles.equalColumn]}>
          <Text style={styles.cardTitle}>Community DateTimePicker</Text>
          {Platform.OS === "android" ? (
            <Button
              title="Open native date picker"
              onPress={() => DateTimePickerAndroid.open({
                ...bounds,
                mode: "date",
                value: date,
                onValueChange: (_, selected) => setDate(selected),
              })}
            />
          ) : (
            <>
              <Button title="Open native date picker" onPress={() => setOpen(true)} />
              <PickerModal open={open} close={close} title="Native date picker" closeLabel="Close">
                <DateTimePicker
                  {...bounds}
                  themeVariant={dark ? "dark" : "light"}
                  display="spinner"
                  style={styles.nativeSpinner}
                  mode="date"
                  value={date}
                  onValueChange={(_, selected) => setDate(selected)}
                />
              </PickerModal>
            </>
          )}
        </View>
      </View>
    </View>
  );
}
