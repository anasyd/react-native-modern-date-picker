import React, { useState } from "react";
import { registerRootComponent } from "expo";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Button, View, Text, ScrollView, StyleSheet, Modal, Pressable } from "react-native";

import PickerGallery from "./PickerGallery";
import { playPickerHaptic } from "./haptics";
import ModernDatePicker from "@anasyd/react-native-modern-date-picker";

function App() {
  const [showGallery, setShowGallery] = useState(false);
  // State for modal-based pickers
  const [activePicker, setActivePicker] = useState(null); // 'date', 'time', 'datetime', 'age', 'business', or null

  const [dateValue, setDateValue] = useState(null);
  const [timeValue, setTimeValue] = useState(null);
  const [datetimeValue, setDatetimeValue] = useState(null);
  const [ageValue, setAgeValue] = useState(null);
  const [businessHoursValue, setBusinessHoursValue] = useState(null);

  // State for inline picker
  const [showInlinePicker, setShowInlinePicker] = useState(true);
  const [inlineValue, setInlineValue] = useState(new Date());

  const formatDateTime = (date) => {
    if (!date) return "None";
    return date.toLocaleString();
  };

  const formatTime = (date) => {
    if (!date) return "None";
    return date.toLocaleTimeString();
  };

  if (showGallery) {
    return <PickerGallery onBack={() => setShowGallery(false)} />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.title}>Modern Date Picker Demo</Text>
        <Button title="Open picker gallery" onPress={() => setShowGallery(true)} />
        <Text style={styles.subtitle}>
          Standalone picker - use inline or in your own modal
        </Text>
      </View>

      {/* Inline Picker Example */}
      <View style={styles.pickerSection}>
        <Text style={styles.sectionTitle}>Inline Date Picker</Text>
        <Text style={styles.value}>
          Selected: {inlineValue ? inlineValue.toDateString() : "None"}
        </Text>
        <Button
          title={showInlinePicker ? "Hide Inline Picker" : "Show Inline Picker"}
          onPress={() => setShowInlinePicker(!showInlinePicker)}
        />
        {showInlinePicker && (
          <View style={styles.pickerContainer}>
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              mode="date"
              value={inlineValue}
              onChange={setInlineValue}
              maxDate={new Date()}
              theme={{
                preset: "light",
                palette: {
                  primary: "#ffffff",
                  secondary: "#000000",
                  accent: "#2563eb",
                },
              }}
            />
          </View>
        )}
      </View>

      {/* Modal-based Pickers */}
      <View style={styles.pickerSection}>
        <Text style={styles.sectionTitle}>Date Only (in Modal)</Text>
        <Text style={styles.value}>
          Selected: {dateValue ? dateValue.toDateString() : "None"}
        </Text>
        <Button title="Pick Date" onPress={() => setActivePicker("date")} />
      </View>

      <View style={styles.pickerSection}>
        <Text style={styles.sectionTitle}>Time Only (in Modal)</Text>
        <Text style={styles.value}>Selected: {formatTime(timeValue)}</Text>
        <Button title="Pick Time" onPress={() => setActivePicker("time")} />
      </View>

      <View style={styles.pickerSection}>
        <Text style={styles.sectionTitle}>Date & Time (in Modal)</Text>
        <Text style={styles.value}>
          Selected: {formatDateTime(datetimeValue)}
        </Text>
        <Button
          title="Pick DateTime"
          onPress={() => setActivePicker("datetime")}
        />
      </View>

      <View style={styles.pickerSection}>
        <Text style={styles.sectionTitle}>Age Restricted (18-65)</Text>
        <Text style={styles.value}>
          Selected: {ageValue ? ageValue.toDateString() : "None"}
        </Text>
        <Button title="Pick Birth Date" onPress={() => setActivePicker("age")} />
      </View>

      <View style={styles.pickerSection}>
        <Text style={styles.sectionTitle}>Business Hours (9 AM - 5 PM)</Text>
        <Text style={styles.value}>
          Selected: {formatTime(businessHoursValue)}
        </Text>
        <Button
          title="Pick Business Hours"
          onPress={() => setActivePicker("business")}
        />
      </View>

      {/* Modal for Date Picker */}
      <Modal
        visible={activePicker === "date"}
        transparent
        animationType="slide"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivePicker(null)}
          />
          <View style={styles.modalContent} pointerEvents="box-none">
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              mode="date"
              value={dateValue}
              onChange={setDateValue}
              onSelect={(date) => {
                setDateValue(date);
                setActivePicker(null); // Close modal on selection
              }}
              maxDate={new Date()}
              theme={{
                preset: "light",
                palette: {
                  primary: "#ffffff",
                  secondary: "#ff0000ff",
                  accent: "#2563eb",
                },
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal for Time Picker */}
      <Modal
        visible={activePicker === "time"}
        transparent
        animationType="slide"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivePicker(null)}
          />
          <View style={styles.modalContent} pointerEvents="box-none">
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              mode="time"
              value={timeValue}
              onChange={setTimeValue}
              onSelect={(time) => {
                setTimeValue(time);
                setActivePicker(null);
              }}
              is24Hour={true}
              minuteInterval={1}
              theme={{
                preset: "light",
                palette: {
                  primary: "#3cff01ff",
                  secondary: "#ff0000ff",
                  accent: "#073828ff",
                },
                options: { autoContrast: false },
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal for DateTime Picker */}
      <Modal
        visible={activePicker === "datetime"}
        transparent
        animationType="slide"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivePicker(null)}
          />
          <View style={styles.modalContent} pointerEvents="box-none">
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              mode="datetime"
              value={datetimeValue}
              onChange={setDatetimeValue}
              onSelect={(datetime) => {
                setDatetimeValue(datetime);
                setActivePicker(null);
              }}
              is24Hour={false}
              minuteInterval={15}
              minDate={new Date()} // Test: only allow today and times after current time
              theme={{
                preset: "dark",
                palette: {
                  primary: "#1f2937",
                  secondary: "#ffffff",
                  accent: "#f59e0b",
                },
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal for Age Picker */}
      <Modal
        visible={activePicker === "age"}
        transparent
        animationType="slide"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivePicker(null)}
          />
          <View style={styles.modalContent} pointerEvents="box-none">
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              mode="date"
              value={ageValue}
              onChange={setAgeValue}
              onSelect={(date) => {
                setAgeValue(date);
                setActivePicker(null);
              }}
              minAge={18}
              maxAge={65}
              theme={{
                preset: "light",
                palette: {
                  primary: "#ffffff",
                  secondary: "#000000",
                  accent: "#8b5cf6",
                },
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Modal for Business Hours Picker */}
      <Modal
        visible={activePicker === "business"}
        transparent
        animationType="slide"
        onRequestClose={() => setActivePicker(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setActivePicker(null)}
          />
          <View style={styles.modalContent} pointerEvents="box-none">
            <ModernDatePicker
              onHaptic={playPickerHaptic}
              mode="time"
              value={businessHoursValue}
              onChange={setBusinessHoursValue}
              onSelect={(time) => {
                setBusinessHoursValue(time);
                setActivePicker(null);
              }}
              is24Hour={false}
              minuteInterval={15}
              minTime={{ hour: 9, minute: 0 }}
              maxTime={{ hour: 17, minute: 0 }}
              theme={{
                preset: "light",
                palette: {
                  primary: "#ffffff",
                  secondary: "#8228acff",
                  accent: "#ef4444",
                },
              }}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  content: {
    padding: 20,
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    alignItems: "center",
  },
  section: {
    alignItems: "center",
    marginBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
  },
  pickerSection: {
    width: "100%",
    backgroundColor: "#ffffff",
    padding: 20,
    marginBottom: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 8,
  },
  value: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 16,
  },
  pickerContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    backgroundColor: "transparent",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
});

function Root() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <App />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

registerRootComponent(Root);
