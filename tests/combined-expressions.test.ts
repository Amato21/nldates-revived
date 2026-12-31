import "./setup";
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import NLDParser from "../src/parser";
import moment from "moment";

// Per language: a day with a delay, a day with a clock time, a weekday range,
// "next week" (a range of days) and "next month" (not one).
const CASES: Record<string, { delay: string[]; clock: string[]; range: string; week: string; month: string }> = {
  en: { delay: ["today in 3 minutes"], clock: ["tomorrow at 3pm"], range: "from monday to friday", week: "next week", month: "next month" },
  fr: { delay: ["aujourd'hui dans 3 minutes"], clock: ["demain à 15h"], range: "de lundi à vendredi", week: "la semaine prochaine", month: "le mois prochain" },
  es: { delay: ["hoy en 3 minutos"], clock: ["mañana a las 15h"], range: "de lunes a viernes", week: "la semana que viene", month: "el mes que viene" },
  it: { delay: ["oggi tra 3 minuti"], clock: ["domani alle 15"], range: "da lunedì a venerdì", week: "la settimana prossima", month: "il mese prossimo" },
  de: { delay: ["heute in 3 Minuten"], clock: ["morgen um 15 Uhr"], range: "von Montag bis Freitag", week: "nächste Woche", month: "nächsten Monat" },
  pt: { delay: ["hoje em 3 minutos", "hoje daqui a 3 minutos"], clock: ["amanhã às 15h"], range: "de segunda-feira a sexta-feira", week: "próxima semana", month: "próximo mês" },
  nl: { delay: ["vandaag over 3 minuten"], clock: ["morgen om 15:00"], range: "van maandag tot vrijdag", week: "volgende week", month: "volgende maand" },
  ru: { delay: ["сегодня через 3 минуты"], clock: ["завтра в 15:00"], range: "с понедельника по пятницу", week: "следующая неделя", month: "следующий месяц" },
  uk: { delay: ["сьогодні через 3 хвилини"], clock: ["завтра о 15:00"], range: "з понеділка до п'ятниці", week: "наступний тиждень", month: "наступний місяць" },
  ja: { delay: ["今日3分後", "今日の3分後"], clock: ["明日15時"], range: "月曜日から金曜日まで", week: "来週", month: "来月" },
  "zh.hant": { delay: ["今天3分鐘後"], clock: ["明天下午3點", "明天15:00"], range: "從星期一到星期五", week: "下週", month: "下個月" },
  ko: { delay: ["오늘 3분 후"], clock: ["내일 오후 3시", "내일 15시", "내일 에 15시"], range: "월요일부터 금요일까지", week: "다음 주", month: "다음 달" },
};

describe("combined expressions", () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29, 10, 37)); // Tuesday
  });
  afterAll(() => { vi.useRealTimers(); });

  describe.each(Object.entries(CASES))("%s", (lang, cases) => {
    const parse = (text: string) => {
      const parser = new NLDParser([lang]);
      return {
        date: moment(parser.getParsedDate(text, "monday")).format("YYYY-MM-DD HH:mm"),
        hasTime: parser.hasTimeComponent(text),
        range: parser.getParsedDateRange(text, "monday"),
      };
    };

    it.each(cases.delay)("%s", (text) => {
      expect(parse(text)).toMatchObject({ date: "2026-12-29 10:40", hasTime: true });
    });

    it.each(cases.clock)("%s", (text) => {
      expect(parse(text)).toMatchObject({ date: "2026-12-30 15:00", hasTime: true });
    });

    it("weekday range", () => {
      const range = parse(cases.range).range;
      expect(range?.dateList?.map(d => d.format("MM-DD"))).toEqual(["01-04", "01-05", "01-06", "01-07", "01-08"]);
    });

    it("next week is the whole week, next month is not", () => {
      expect(parse(cases.week).range?.dateList).toHaveLength(7);
      expect(parse(cases.month).range).toBeNull();
    });
  });
});
