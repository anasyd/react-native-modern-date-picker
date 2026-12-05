import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform, StyleSheet, Text, View } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import ModernDatePicker from "@anasyd/react-native-modern-date-picker";
import { Choice, demoTheme, SelectedValue, styles } from "./GalleryUI";
import { playPickerHaptic } from "./haptics";

const nativeGlass = Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
const androidBlur = Platform.OS === "android" && Number(Platform.Version) >= 31;
const clear = { backgroundColor: "transparent" };
const slots = { header: clear, body: clear };
const timeFormat = { hour: "2-digit", minute: "2-digit" };

export default function GlassPicker() {
  const target = useRef(null);
  const [enabled, setEnabled] = useState(true);
  const [reduceTransparency, setReduceTransparency] = useState(Platform.OS === "ios");
  const [time, setTime] = useState(() => {
    const initial = new Date();
    initial.setHours(14, 30, 0, 0);
    return initial;
  });

  useEffect(() => {
    if (!nativeGlass) return;
    let current = true;
    const subscription = AccessibilityInfo.addEventListener("reduceTransparencyChanged", (value) => {
      current = false;
      setReduceTransparency(value);
    });
    AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      if (current) setReduceTransparency(value);
    }).catch(() => {});
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);

  const showGlass = enabled && !reduceTransparency && (nativeGlass || androidBlur);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">Glass time picker</Text>
      <View style={styles.themeOptions} accessibilityRole="radiogroup">
        <Choice label="Glass" checked={enabled} onPress={() => setEnabled(true)} />
        <Choice label="Solid" checked={!enabled} onPress={() => setEnabled(false)} />
      </View>
      <Text style={styles.detail} accessibilityLiveRegion="polite">
        {showGlass ? (nativeGlass ? "Liquid Glass" : "Frosted blur") : "Solid surface"}
      </Text>
      <SelectedValue value={time} format={timeFormat} />
      <View style={local.surface}>
        {showGlass && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <BlurTargetView ref={target} style={local.backdrop}>
              <View style={local.wash} />
            </BlurTargetView>
            {nativeGlass ? (
              <GlassView style={local.material} glassEffectStyle="regular" colorScheme="light" tintColor="#ffffff66" />
            ) : (
              <BlurView style={local.material} blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" tint="light" intensity={72} />
            )}
          </View>
        )}
        <ModernDatePicker
          mode="time"
          value={time}
          onChange={setTime}
          onHaptic={playPickerHaptic}
          theme={demoTheme}
          maxBodyHeight={220}
          style={showGlass ? clear : undefined}
          styleSlots={showGlass ? slots : undefined}
        />
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  surface: { width: "100%", maxWidth: 400, alignSelf: "center", borderRadius: 20, overflow: "hidden" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "#d9ece4" },
  wash: { position: "absolute", width: "65%", height: "175%", right: "-17%", top: "-20%", borderRadius: 140, backgroundColor: "#c6d9ee", transform: [{ rotate: "32deg" }] },
  material: { ...StyleSheet.absoluteFillObject, borderRadius: 20, overflow: "hidden" },
});
