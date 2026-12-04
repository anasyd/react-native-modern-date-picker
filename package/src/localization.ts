type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type LocaleInfo = {
  language: string;
  script?: string;
  region?: string;
  maximize?: () => LocaleInfo;
  getWeekInfo?: () => { firstDay: number };
  weekInfo?: { firstDay: number };
  getTextInfo?: () => { direction: "ltr" | "rtl" };
  textInfo?: { direction: "ltr" | "rtl" };
};

// CLDR firstDay territory data for runtimes without Intl.Locale week info.
// https://github.com/unicode-org/cldr-json/blob/main/cldr-json/cldr-core/supplemental/weekData.json
const sundayRegions = new Set(
  "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW".split(" ")
);
const saturdayRegions = new Set("AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY".split(" "));
const likelyRegions: Record<string, string> = {
  ar: "EG", bn: "BD", dv: "MV", en: "US", fa: "IR", he: "IL", hi: "IN",
  id: "ID", ja: "JP", km: "KH", ko: "KR", lo: "LA", my: "MM", ne: "NP",
  pt: "BR", th: "TH", ur: "PK",
};
const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const rtlScripts = /^(Adlm|Arab|Hebr|Mand|Mend|Nkoo|Rohg|Samr|Syrc|Thaa|Yezi)$/i;
const rtlLanguages = /^(ar|ckb|dv|fa|he|iw|ks|nqo|ps|sd|ug|ur|yi)$/;

export function resolveCalendarLocale(
  locale: string | undefined,
  firstDayOfWeek: Weekday | undefined,
  nativeRTL: boolean
) {
  const resolved = new Intl.DateTimeFormat(locale || undefined).resolvedOptions().locale;
  // DateTimeFormat drops Unicode extensions such as fw and rg.
  const tag = locale || resolved;
  const { Locale } = Intl as typeof Intl & { Locale?: new (tag: string) => LocaleInfo };
  const info = typeof Locale === "function" ? new Locale(tag) : undefined;
  const maximized = info?.maximize?.();
  const unicodeExtension = tag.match(/-u-((?:[a-z0-9]{2,8}-)*[a-z0-9]{2,8})/i)?.[1];
  const weekOverride = weekdays.indexOf(unicodeExtension?.match(/(?:^|-)fw-([a-z]{3})(?:-|$)/i)?.[1].toLowerCase() ?? "");
  const regionOverride = unicodeExtension?.match(/(?:^|-)rg-([a-z]{2}|\d{3})zzzz(?:-|$)/i)?.[1];
  const parts = tag.match(/^([a-z]{2,8})(?:-([a-z]{4}))?(?:-([a-z]{2}|\d{3})(?=-|$))?/i);
  const language = info?.language ?? parts?.[1]?.toLowerCase();
  const script = maximized?.script ?? parts?.[2];
  const region = (regionOverride ?? maximized?.region ?? parts?.[3] ?? likelyRegions[language ?? ""] ?? "001").toUpperCase();
  const localeWeek = info?.getWeekInfo?.() ?? info?.weekInfo;
  const regionalWeekStart = sundayRegions.has(region) ? 0 : saturdayRegions.has(region) ? 6 : region === "MV" ? 5 : 1;
  const weekStart = firstDayOfWeek ?? (
    weekOverride >= 0 ? weekOverride : regionOverride || !localeWeek ? regionalWeekStart : localeWeek.firstDay % 7
  );
  const localeText = info?.getTextInfo?.() ?? info?.textInfo;
  const rtl = script ? rtlScripts.test(script) :
    (localeText?.direction === "rtl" || rtlLanguages.test(language ?? ""));
  const direction = rtl || (!locale && nativeRTL) ? "rtl" : "ltr";

  return { weekStart, direction } as const;
}
