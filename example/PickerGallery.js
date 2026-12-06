import React, { useState } from "react";
import {
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { playPickerHaptic } from "./haptics";
import ModernDatePicker from "./GlassPicker";

import { AppointmentForm, LocalizedCalendar, NativeComparison } from "./GalleryScenarios";
import { Button, PickerModal, SelectedValue, useStyles } from "./GalleryUI";

function atTime(hour, minute = 0) {
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date;
}

const dateFormat = { dateStyle: "medium" };
const timeFormat = { timeStyle: "short", hour12: false };
const samples = [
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

function PickerDemo({ sample, wide }) {
  const styles = useStyles();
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

        />
      </PickerModal>
    </View>
  );
}

export default function PickerGallery() {
  const styles = useStyles();
  const [expanded, setExpanded] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 760 * fontScale;
  return (
    <>
      <Button title={expanded ? "Hide additional examples" : "Additional examples"} onPress={() => setExpanded(!expanded)} />
      {expanded && <>
        <AppointmentForm />
        <LocalizedCalendar />
        <NativeComparison wide={wide} />
        <View style={[styles.sampleGroup, wide && styles.sampleRow]}>
          {samples.map((sample) => <PickerDemo key={sample.title} sample={sample} wide={wide} />)}
        </View>
      </>}
    </>
  );
}
