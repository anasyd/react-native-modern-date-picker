import { Platform } from "react-native";
import {
  AndroidHaptics,
  selectionAsync,
  impactAsync,
  ImpactFeedbackStyle,
  performAndroidHapticsAsync,
} from "expo-haptics";

export function playPickerHaptic(intensity) {
  if (Platform.OS === "android") {
    return performAndroidHapticsAsync(
      intensity === "medium" ? AndroidHaptics.Context_Click : AndroidHaptics.Clock_Tick,
    );
  }
  if (Platform.OS === "ios" && intensity === "light") return selectionAsync();
  return impactAsync(
    intensity === "medium" ? ImpactFeedbackStyle.Medium : ImpactFeedbackStyle.Light,
  );
}
