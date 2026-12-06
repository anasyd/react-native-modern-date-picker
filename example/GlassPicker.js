import React, { useEffect, useRef, useState, useContext } from "react";
import { AccessibilityInfo, Platform, StyleSheet, View } from "react-native";
import { BlurTargetView, BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import ModernDatePicker, { createTheme } from "@anasyd/react-native-modern-date-picker";
import { AppearanceContext, darkCardColor, demoTheme } from "./GalleryUI";

const nativeGlass = Platform.OS === "ios" && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
const androidBlur = Platform.OS === "android" && Number(Platform.Version) >= 31;
const lightTheme = createTheme(demoTheme);
const darkTheme = createTheme({ preset: "dark", palette: { primary: darkCardColor, accent: "#99dcc7" }, overrides: { shadows: {} } });
const clear = { backgroundColor: "transparent" };
const slots = { header: clear, body: clear };
function renderGlassBand(borderRadius, scheme, tintColor) {
  return <GlassView pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill, { borderRadius }]} glassEffectStyle="regular" colorScheme={scheme} tintColor={tintColor} />;
}

export default function GlassPicker(props) {
  const target = useRef(null);
  const { dark, glass: enabled } = useContext(AppearanceContext);
  const theme = dark ? darkTheme : lightTheme;
  const scheme = theme.colorScheme;
  const selectionScheme = dark ? "light" : "dark";
  const [reduceTransparency, setReduceTransparency] = useState(Platform.OS === "ios");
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
    <View style={[local.surface, props.style]}>
      {showGlass && (
        <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {androidBlur && <BlurTargetView ref={target} style={StyleSheet.absoluteFill} />}
          {nativeGlass ? (
            <GlassView style={local.material} glassEffectStyle="regular" colorScheme={scheme} />
          ) : (
            <BlurView style={local.material} blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" tint={scheme} intensity={72} />
          )}
        </View>
      )}
      <ModernDatePicker
        {...props}
        theme={theme}
        style={[local.inner, showGlass && clear]}
        styleSlots={showGlass ? slots : undefined}
        selectedDayTextColor={showGlass && nativeGlass ? theme.colors.onAccent : undefined}
        renderCalendarSelection={showGlass && nativeGlass ? part => part === "endpoint"
          ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 18, backgroundColor: theme.colors.accent + "55" }]} />
          : renderGlassBand(18, selectionScheme, theme.colors.accent + "dd") : undefined}
        renderSelectionBand={showGlass && nativeGlass ? (radius, appearance) => renderGlassBand(radius, appearance.colorScheme, appearance.tintColor) : undefined}
      />
    </View>
  );
}

const local = StyleSheet.create({
  surface: { width: "100%", maxWidth: 400, alignSelf: "center", borderRadius: 20, overflow: "hidden" },
  inner: { borderRadius: 0 },
  material: { ...StyleSheet.absoluteFill, borderRadius: 20 },
});
