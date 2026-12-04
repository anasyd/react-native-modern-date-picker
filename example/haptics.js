import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";

export function playPickerHaptic(intensity) {
  return impactAsync(
    intensity === "medium" ? ImpactFeedbackStyle.Medium : ImpactFeedbackStyle.Light,
  );
}
