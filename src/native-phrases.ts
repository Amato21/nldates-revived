// Phrasings the translation dictionaries can't express: they are grammar, not
// single words.

// Leading article or preposition: "el lunes pasado", "в прошлый понедельник".
export const LEADING_PARTICLE = /^(?:el|la|o|a|am|в|во|у)\s+/i;

const CJK_ALIASES: Record<string, Record<string, string>> = {
  "zh.hant": { "明年": "下年", "去年": "上年", "今年": "這年" },
  ko: { "내년": "다음 년", "작년": "지난 년", "올해": "이번 년" },
};

export function applyAliases(text: string, languages: string[]): string {
  for (const lang of languages) {
    const alias = CJK_ALIASES[lang]?.[text];
    if (alias) return alias;
  }
  return text;
}

export type NativePhrase =
  | { kind: "weekday"; weekOffset: number; dayIndex: number } // Sunday = 0
  | { kind: "date"; year: number | null; month: number; day: number };

// "Last week's Saturday" is a weekday of the previous week, which is not the
// same thing as "last Saturday".
// Chinese 上週一 / 上星期一 is literally "last week's Monday".
const WEEK_OF: { lang: string; pattern: RegExp; offsets: Record<string, number>; days: string }[] = [
  { lang: "ja", pattern: /^(先週|今週|来週)の?([日月火水木金土])曜日?$/, offsets: { "先週": -1, "今週": 0, "来週": 1 }, days: "日月火水木金土" },
  { lang: "zh.hant", pattern: /^(上)[個个]?(?:週|周|星期|禮拜|礼拜)([日天一二三四五六])$/, offsets: { "上": -1 }, days: "日一二三四五六" },
  { lang: "ko", pattern: /^(지난|이번|다음)\s*주\s*([일월화수목금토])요일$/, offsets: { "지난": -1, "이번": 0, "다음": 1 }, days: "일월화수목금토" },
];

const CJK_DATES: { langs: string[]; pattern: RegExp }[] = [
  { langs: ["ja", "zh.hant"], pattern: /^(?:(\d{2}|\d{4})年)?(\d{1,2})月(\d{1,2})[日号號]$/ },
  { langs: ["ko"], pattern: /^(?:(\d{2}|\d{4})년\s*)?(\d{1,2})월\s*(\d{1,2})일$/ },
];

export function matchNativePhrase(text: string, languages: string[]): NativePhrase | null {
  for (const { lang, pattern, offsets, days } of WEEK_OF) {
    const m = languages.includes(lang) ? text.match(pattern) : null;
    if (m) return { kind: "weekday", weekOffset: offsets[m[1]], dayIndex: m[2] === "天" ? 0 : days.indexOf(m[2]) };
  }
  for (const { langs, pattern } of CJK_DATES) {
    const m = langs.some(l => languages.includes(l)) ? text.match(pattern) : null;
    if (m) {
      const year = m[1] ? Number(m[1].length === 2 ? `20${m[1]}` : m[1]) : null;
      return { kind: "date", year, month: Number(m[2]), day: Number(m[3]) };
    }
  }
  return null;
}

// Article a "next week" phrase may start with.
export const WEEK_ARTICLE = "(?:(?:in the|in der|en la|nella|the|la|le|el|il|a|o|der|die|de|na|на)\\s+)?";

const AM = "上午|早上|凌晨|午前|오전|새벽|아침";
const PM = "下午|晚上|午後|오후|저녁|밤";
const CLOCK = new RegExp(
  `^(${AM}|${PM})?\\s*(\\d{1,2})(?:\\s*(:|h|時|时|點|点|시)\\s*(\\d{2}|半|반)?\\s*(?:分|분)?)?\\s*(a\\.?m\\.?|p\\.?m\\.?|uhr|uur)?(?:에)?$`, "i");

// "15:00", "15h30", "3pm", "下午3點", "오후 3시". A bare number counts only
// when an "at" word preceded it ("alle 15").
export function parseClock(text: string, afterAtWord: boolean): { hour: number; minute: number } | null {
  const match = text.match(CLOCK);
  if (!match) return null;
  const [, period, hourText, separator, minuteText, suffix] = match;
  if (!period && !separator && !suffix && !afterAtWord) return null;
  let hour = Number(hourText);
  const minute = minuteText === "半" || minuteText === "반" ? 30 : Number(minuteText ?? 0);
  const marker = suffix?.toLowerCase() ?? "";
  const isPm = marker.startsWith("p") || (!!period && PM.split("|").includes(period));
  const isAm = marker.startsWith("a") || (!!period && AM.split("|").includes(period));
  if (isPm && hour < 12) hour += 12;
  if (isAm && hour === 12) hour = 0;
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

// Japanese and Korean mark ranges after each day instead of before.
const POSTPOSED_RANGES: { lang: string; pattern: RegExp; days: string }[] = [
  { lang: "ja", pattern: /^([日月火水木金土])曜日?から\s*([日月火水木金土])曜日?まで$/, days: "日月火水木金土" },
  { lang: "ko", pattern: /^([일월화수목금토])요일\s*부터\s*([일월화수목금토])요일\s*까지$/, days: "일월화수목금토" },
];

export function matchPostposedRange(text: string, languages: string[]): [number, number] | null {
  for (const { lang, pattern, days } of POSTPOSED_RANGES) {
    const m = languages.includes(lang) ? text.match(pattern) : null;
    if (m) return [days.indexOf(m[1]), days.indexOf(m[2])];
  }
  return null;
}
