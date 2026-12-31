import "./setup";
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import NLDParser from "../src/parser";
import moment from "moment";
import { logger } from "../src/logger";

type L = {
  days: string[]; // monday..sunday
  last: (i: number) => string; next: (i: number) => string; this: (i: number) => string;
  alt?: Record<string, (i: number) => string>;
  words: Record<string, string>;
};
const ru = ["понедельник","вторник","среда","четверг","пятница","суббота","воскресенье"];
const ruA = ["понедельник","вторник","среду","четверг","пятницу","субботу","воскресенье"];
const uk = ["понеділок","вівторок","середа","четвер","п'ятниця","субота","неділя"];
const rg = (i: number, m: string, f: string, n: string) => ([2,4,5].includes(i) ? f : i === 6 ? n : m);
const en = ["monday","tuesday","wednesday","thursday","friday","saturday","sunday"];
const fr = ["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"];
const es = ["lunes","martes","miércoles","jueves","viernes","sábado","domingo"];
const it_ = ["lunedì","martedì","mercoledì","giovedì","venerdì","sabato","domenica"];
const de = ["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
const pt = ["segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado","domingo"];
const nl = ["maandag","dinsdag","woensdag","donderdag","vrijdag","zaterdag","zondag"];
const ja = ["月曜日","火曜日","水曜日","木曜日","金曜日","土曜日","日曜日"];
const zh = ["星期一","星期二","星期三","星期四","星期五","星期六","星期日"];
const ko = ["월요일","화요일","수요일","목요일","금요일","토요일","일요일"];
const keys = ["today","tomorrow","yesterday","in3d","3dago","in2w","2wago","in2mo","2moago","nweek","lweek","nmonth","lmonth","nyear","lyear","dFull","dShort","dBare"];
const w = (v: string[]) => Object.fromEntries(keys.map((k, i) => [k, v[i]]));

const langs: Record<string, L> = {
  en: { days: en, last: i=>`last ${en[i]}`, next: i=>`next ${en[i]}`, this: i=>`this ${en[i]}`,
    words: w(["today","tomorrow","yesterday","in 3 days","3 days ago","in 2 weeks","2 weeks ago","in 2 months","2 months ago","next week","last week","next month","last month","next year","last year","5 November 2025","5 November 26","5 November"]) },
  fr: { days: fr, last: i=>`${fr[i]} dernier`, next: i=>`${fr[i]} prochain`, this: i=>`ce ${fr[i]}`,
    alt: { "last(passé)": i=>`${fr[i]} passé` },
    words: w(["aujourd'hui","demain","hier","dans 3 jours","il y a 3 jours","dans 2 semaines","il y a 2 semaines","dans 2 mois","il y a 2 mois","la semaine prochaine","la semaine dernière","le mois prochain","le mois dernier","l'année prochaine","l'année dernière","5 novembre 2025","5 novembre 26","5 novembre"]) },
  es: { days: es, last: i=>`${es[i]} pasado`, next: i=>`próximo ${es[i]}`, this: i=>`este ${es[i]}`,
    alt: { "last(el X pasado)": i=>`el ${es[i]} pasado`, "next(X que viene)": i=>`${es[i]} que viene` },
    words: w(["hoy","mañana","ayer","en 3 días","hace 3 días","en 2 semanas","hace 2 semanas","en 2 meses","hace 2 meses","la próxima semana","la semana pasada","el próximo mes","el mes pasado","el próximo año","el año pasado","5 de noviembre de 2025","5 noviembre 26","5 de noviembre"]) },
  it: { days: it_, last: i=>`${it_[i]} ${i===6?"scorsa":"scorso"}`, next: i=>`${it_[i]} ${i===6?"prossima":"prossimo"}`, this: i=>`${i===6?"questa":"questo"} ${it_[i]}`,
    words: w(["oggi","domani","ieri","tra 3 giorni","3 giorni fa","tra 2 settimane","2 settimane fa","tra 2 mesi","2 mesi fa","la settimana prossima","la settimana scorsa","il mese prossimo","il mese scorso","l'anno prossimo","l'anno scorso","5 novembre 2025","5 novembre 26","5 novembre"]) },
  de: { days: de, last: i=>`letzten ${de[i]}`, next: i=>`nächsten ${de[i]}`, this: i=>`diesen ${de[i]}`,
    alt: { "last(letzter)": i=>`letzter ${de[i]}`, "next(nächster)": i=>`nächster ${de[i]}` },
    words: w(["heute","morgen","gestern","in 3 Tagen","vor 3 Tagen","in 2 Wochen","vor 2 Wochen","in 2 Monaten","vor 2 Monaten","nächste Woche","letzte Woche","nächsten Monat","letzten Monat","nächstes Jahr","letztes Jahr","5. November 2025","5. November 26","5. November"]) },
  pt: { days: pt, last: i=>`${pt[i]} ${i>=5?"passado":"passada"}`, next: i=>`${i>=5?"próximo":"próxima"} ${pt[i]}`, this: i=>`${i>=5?"este":"esta"} ${pt[i]}`,
    words: w(["hoje","amanhã","ontem","em 3 dias","há 3 dias","em 2 semanas","há 2 semanas","em 2 meses","há 2 meses","próxima semana","semana passada","próximo mês","mês passado","próximo ano","ano passado","5 de novembro de 2025","5 novembro 26","5 de novembro"]) },
  nl: { days: nl, last: i=>`vorige ${nl[i]}`, next: i=>`volgende ${nl[i]}`, this: i=>`deze ${nl[i]}`,
    alt: { "last(afgelopen)": i=>`afgelopen ${nl[i]}`, "next(komende)": i=>`komende ${nl[i]}` },
    words: w(["vandaag","morgen","gisteren","over 3 dagen","3 dagen geleden","over 2 weken","2 weken geleden","over 2 maanden","2 maanden geleden","volgende week","vorige week","volgende maand","vorige maand","volgend jaar","vorig jaar","5 november 2025","5 november 26","5 november"]) },
  ru: { days: ru, last: i=>`${rg(i,"прошлый","прошлая","прошлое")} ${ru[i]}`, next: i=>`${rg(i,"следующий","следующая","следующее")} ${ru[i]}`, this: i=>`${rg(i,"этот","эта","это")} ${ru[i]}`,
    alt: { "last(в прошлый X)": i=>`в ${rg(i,"прошлый","прошлую","прошлое")} ${ruA[i]}` },
    words: w(["сегодня","завтра","вчера","через 3 дня","3 дня назад","через 2 недели","2 недели назад","через 2 месяца","2 месяца назад","на следующей неделе","на прошлой неделе","в следующем месяце","в прошлом месяце","в следующем году","в прошлом году","5 ноября 2025","5 ноября 26","5 ноября"]) },
  uk: { days: uk, last: i=>`${rg(i,"минулий","минула","минула")} ${uk[i]}`, next: i=>`${rg(i,"наступний","наступна","наступна")} ${uk[i]}`, this: i=>`${rg(i,"цей","ця","ця")} ${uk[i]}`,
    words: w(["сьогодні","завтра","вчора","через 3 дні","3 дні тому","через 2 тижні","2 тижні тому","через 2 місяці","2 місяці тому","наступного тижня","минулого тижня","наступного місяця","минулого місяця","наступного року","минулого року","5 листопада 2025","5 листопада 26","5 листопада"]) },
  ja: { days: ja, last: i=>`先週の${ja[i]}`, next: i=>`来週の${ja[i]}`, this: i=>`今週の${ja[i]}`,
    alt: { "last(前X)": i=>`前${ja[i]}`, "next(次の)": i=>`次の${ja[i]}` },
    words: w(["今日","明日","昨日","3日後","3日前","2週間後","2週間前","2ヶ月後","2ヶ月前","来週","先週","来月","先月","来年","去年","2025年11月5日","26年11月5日","11月5日"]) },
  "zh.hant": { days: zh, last: i=>`上${zh[i]}`, next: i=>`下${zh[i]}`, this: i=>`這${zh[i]}`,
    alt: { "last(上週X)": i=>`上週${"一二三四五六日"[i]}`, "next(下個X)": i=>`下個${zh[i]}` },
    words: w(["今天","明天","昨天","3天後","3天前","2週後","2週前","2個月後","2個月前","下週","上週","下個月","上個月","明年","去年","2025年11月5日","26年11月5日","11月5日"]) },
  ko: { days: ko, last: i=>`지난 ${ko[i]}`, next: i=>`다음 ${ko[i]}`, this: i=>`이번 ${ko[i]}`,
    alt: { "last(지난주 X)": i=>`지난주 ${ko[i]}`, "next(다음 주 X)": i=>`다음 주 ${ko[i]}` },
    words: w(["오늘","내일","어제","3일 후","3일 전","2주 후","2주 전","2개월 후","2개월 전","다음 주","지난주","다음 달","지난달","내년","작년","2025년 11월 5일","26년 11월 5일","11월 5일"]) },
};

// Past/future expressions in all 12 languages, phrased the way a native would
// type them. `KNOWN` lists what is currently wrong: those run as it.fails, so
// fixing one turns the suite red until its entry is removed here.
//
// Two expectations are conventions still open for discussion, not settled
// facts: "next <weekday>" = the nearest upcoming one, and a date without a
// year = the nearest occurrence.
const KNOWN = new Set<string>([
  "en last",
  "en next",
  "en this",
  "en dBare",
  "fr last",
  "fr next",
  "fr this",
  "fr last(passé)",
  "fr dShort",
  "fr dBare",
  "es last",
  "es next",
  "es this",
  "es last(el X pasado)",
  "es next(X que viene)",
  "es nweek",
  "es lweek",
  "es lmonth",
  "es lyear",
  "es dBare",
  "it last",
  "it next",
  "it this",
  "it dShort",
  "it dBare",
  "de last",
  "de next",
  "de this",
  "de last(letzter)",
  "de next(nächster)",
  "de in2mo",
  "de dBare",
  "pt last",
  "pt next",
  "pt this",
  "pt nweek",
  "pt lweek",
  "pt lmonth",
  "pt lyear",
  "pt dBare",
  "nl last",
  "nl next",
  "nl this",
  "nl last(afgelopen)",
  "nl next(komende)",
  "nl dShort",
  "nl dBare",
  "ru last",
  "ru next",
  "ru this",
  "ru last(в прошлый X)",
  "ru dShort",
  "ru dBare",
  "uk last",
  "uk next",
  "uk this",
  "uk dShort",
  "uk dBare",
  "ja last",
  "ja next",
  "ja this",
  "ja last(前X)",
  "ja next(次の)",
  "ja nweek",
  "ja lweek",
  "ja lmonth",
  "ja lyear",
  "ja dShort",
  "ja dBare",
  "zh.hant last",
  "zh.hant next",
  "zh.hant this",
  "zh.hant last(上週X)",
  "zh.hant next(下個X)",
  "zh.hant nweek",
  "zh.hant lweek",
  "zh.hant lmonth",
  "zh.hant nyear",
  "zh.hant lyear",
  "zh.hant dFull",
  "zh.hant dShort",
  "zh.hant dBare",
  "ko last",
  "ko next",
  "ko this",
  "ko last(지난주 X)",
  "ko next(다음 주 X)",
  "ko nweek",
  "ko lweek",
  "ko lmonth",
  "ko nyear",
  "ko lyear",
  "ko dFull",
  "ko dShort",
  "ko dBare",
]);

const REFS = [7, 8, 9, 10, 11, 12, 13].map(d => new Date(2026, 11, d, 10, 37, 11)); // Monday to Sunday
const DATE_REF = new Date(2026, 11, 29, 10, 37, 11);

const at = (days: number) => ["YYYY-MM-DD", moment(DATE_REF).add(days, "days").format("YYYY-MM-DD")];
const EXPECTED: Record<string, string[]> = {
  today: at(0), tomorrow: at(1), yesterday: at(-1),
  in3d: at(3), "3dago": at(-3), in2w: at(14), "2wago": at(-14),
  in2mo: ["YYYY-MM-DD", "2027-02-28"], "2moago": ["YYYY-MM-DD", "2026-10-29"],
  nweek: ["GGGG-WW", "2027-01"], lweek: ["GGGG-WW", "2026-52"],
  nmonth: ["YYYY-MM", "2027-01"], lmonth: ["YYYY-MM", "2026-11"],
  nyear: ["YYYY", "2027"], lyear: ["YYYY", "2025"],
  dFull: ["YYYY-MM-DD", "2025-11-05"], dShort: ["YYYY-MM-DD", "2026-11-05"], dBare: ["YYYY-MM-DD", "2026-11-05"],
};

// Offset in days from reference weekday `r` to target weekday `t` (both 0 = Monday).
function expectedOffset(kind: string, r: number, t: number): number {
  if (kind.startsWith("last")) return -(((r - t + 6) % 7) + 1);
  if (kind.startsWith("next")) return ((t - r + 6) % 7) + 1;
  if (kind === "this") return t - r;
  return (t - r + 7) % 7;
}

describe("past/future expressions in every language", () => {
  beforeAll(() => {
    vi.spyOn(logger, "debug").mockImplementation(() => {});
    vi.useFakeTimers();
  });
  afterAll(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  for (const [code, L] of Object.entries(langs)) {
    describe(code, () => {
      let parser: NLDParser;
      beforeAll(() => { parser = new NLDParser([code]); });
      const parse = (ref: Date, text: string) => {
        vi.setSystemTime(ref);
        (parser as any).cache.clear();
        return moment(parser.getParsedDate(text, "monday"));
      };
      const test = (name: string, fn: () => void) =>
        (KNOWN.has(`${code} ${name}`) ? it.fails : it)(name, fn);

      const kinds: Record<string, (i: number) => string> = { last: L.last, next: L.next, this: L.this, bare: i => L.days[i], ...L.alt };
      for (const [kind, phrase] of Object.entries(kinds)) {
        test(kind, () => {
          const wrong: string[] = [];
          REFS.forEach((ref, r) => L.days.forEach((_, t) => {
            const got = parse(ref, phrase(t)).format("YYYY-MM-DD");
            const want = moment(ref).add(expectedOffset(kind, r, t), "days").format("YYYY-MM-DD");
            if (got !== want) wrong.push(`${moment(ref).format("ddd DD")} "${phrase(t)}": ${got}, expected ${want}`);
          }));
          expect(wrong).toEqual([]);
        });
      }

      for (const key of keys) {
        test(key, () => {
          const [format, want] = EXPECTED[key];
          expect(parse(DATE_REF, L.words[key]).format(format), L.words[key]).toBe(want);
        });
      }
    });
  }
});
