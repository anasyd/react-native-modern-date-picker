import { Platform } from "react-native";
import {
  AndroidHaptics,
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
  return impactAsync(
    intensity === "medium" ? ImpactFeedbackStyle.Medium : ImpactFeedbackStyle.Light,
  );
}
