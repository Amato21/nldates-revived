import "./setup";
import { describe, it, expect } from "vitest";
import NLDParser from "../src/parser";
import DateSuggest from "../src/suggest/date-suggest";

// Everything the autosuggest offers must be understood by the parser:
// picking an unrecognized suggestion only shows an error.
describe("every autosuggest suggestion is recognized", () => {
  const prefixes: Record<string, string[]> = {};
  const all = ["en", "fr", "es", "it", "de", "pt", "nl", "ru", "uk", "ja", "zh.hant", "ko"];

  it.each(all)("%s", async (lang) => {
    const t = (await import("../src/lang/helper")).default;
    const first = (key: string) => t(key, lang).split("|")[0];
    prefixes[lang] = ["", first("today"), first("next"), first("last"), first("this"), first("time"),
      "3", `${first("in")} 3`, "3 "];
    const plugin = {
      settings: { languages: [lang], enableSmartSuggestions: false, autosuggestToggleLink: false },
    };
    const suggest = new DateSuggest({} as never, plugin as never);
    const parser = new NLDParser([lang]);
    const timePrefix = `${first("time")}:`;

    const unknown = new Set<string>();
    for (const query of prefixes[lang]) {
      for (const suggestion of suggest.getDateSuggestions({ query } as never)) {
        if (parser.getParsedDateRange(suggestion, "monday")) continue;
        const text = suggestion.startsWith(timePrefix) ? suggestion.slice(timePrefix.length) : suggestion;
        if (Number.isNaN(parser.getParsedDate(text, "monday").getTime())) unknown.add(suggestion);
      }
    }
    expect([...unknown]).toEqual([]);
  });
});
