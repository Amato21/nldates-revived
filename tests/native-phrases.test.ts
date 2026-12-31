import "./setup";
import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import NLDParser from "../src/parser";
import moment from "moment";

const ALL = ["en", "fr", "es", "it", "de", "pt", "nl", "ru", "uk", "ja", "zh.hant", "ko"];

describe("two-digit years and native phrasings", () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29, 10, 37));
  });
  afterAll(() => { vi.useRealTimers(); });

  it.each([
    ["5 novembre 26", "2026-11-05"],
    ["1er mai 27", "2027-05-01"],
    ["5. März 27", "2027-03-05"],
    ["5 novembre 26 à 15h", "2026-11-05"],
    // "15 heures" is a time, never the year 2015
    ["5 novembre 15 heures", "2027-11-05"],
    ["el lunes que viene a las 15h", "2027-01-04"],
    // an impossible date is not silently rolled over to another one
    ["26年2月30日", "Invalid date"],
    ["zzz", "Invalid date"],
  ])("%s -> %s", (text, expected) => {
    const parser = new NLDParser(ALL);
    expect(moment(parser.getParsedDate(text, "monday")).format("YYYY-MM-DD")).toBe(expected);
  });
});
