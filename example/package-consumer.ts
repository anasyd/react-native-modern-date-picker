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
  disabledDate: (day) => day.getDay() === 0,
  disabledTime: (time) => time.getHours() < 9,
  initialView: "days",
  onMonthChange: (month) => month.getMonth(),
  renderDay: ({ defaultContent }) => defaultContent,
  renderHeader: ({ defaultContent }) => defaultContent,
  labels: { done: "Confirm" },
  accessibilityLabels: { day: (_day, formatted) => formatted },
  compact: true,
  minBodyHeight: 180,
  maxBodyHeight: 300,
  styleSlots: { body: { paddingHorizontal: 4 } },
  hapticStyle: { day: "light", year: false },
  wheelMomentum: false,
  value: null,
  onChange: (value: Date) => value.getHours(),
  onHaptic: async () => {},
  theme,
} satisfies ModernDatePickerProps;

export const pickerProps: ComponentProps<typeof ModernDatePicker> = props;
export const themeExports = { ThemeProvider, useTheme };
