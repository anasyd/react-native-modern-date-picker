import type { ComponentProps } from "react";
import ModernDatePicker, {
  createTheme,
  extendTheme,
  ThemeProvider,
  useTheme,
  type ModernDatePickerProps,
} from "@anasyd/react-native-modern-date-picker";

const theme = extendTheme(createTheme({ preset: "light" }), {
  colors: { accent: "#2563eb" },
});

export const props = {
  mode: "datetime",
  minuteInterval: 15,
  weekStartsOn: 1,
  value: null,
  onChange: (value: Date) => value.getHours(),
  onHaptic: async () => {},
  theme,
} satisfies ModernDatePickerProps;

export const pickerProps: ComponentProps<typeof ModernDatePicker> = props;
export const themeExports = { ThemeProvider, useTheme };
