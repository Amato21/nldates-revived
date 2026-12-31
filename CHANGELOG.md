# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed
- Text that is not recognized as a date no longer inserts today's date: your text is left as it is and a message says it was not recognized (commands, autosuggest, date picker and URI handler). For other plugins, `parseDate()` then returns `"Invalid date"`.

### Fixed
- Many phrases that were not understood, and silently gave today's date or a wrong one, now work: "last/next week, month, year" in Spanish, Portuguese, Japanese, Chinese and Korean; `letzten Montag`, `afgelopen maandag`, `el lunes pasado`, `lunes que viene`, `в прошлый понедельник`, `下個星期一`; "last/this/next week's Saturday" in Japanese (`先週の土曜日`) and Korean (`지난주 토요일`); and written dates in Chinese and Korean (`11月5日`, `11월 5일`).
- Two-digit years: `5 novembre 26` means 2026. It was ignored in French, Dutch, Russian and Ukrainian, read as the day in Italian, and as the year 26 in Japanese.
- `@last <weekday>` now means the most recent one before today. On a Friday, `@last Monday` gives the Monday four days earlier, not the one of the previous week; "last week's Monday" phrasings (`先週の月曜日`, `지난주 월요일`, `上週一`) still mean the previous week.
- A day followed by a delay or a time now works in all 12 languages (`hoje em 3 minutos`, `今日3分後`, `明天下午3點`, `내일 15시`, `mañana a las 15h`, `venerdì prossimo alle 15`). `tomorrow in 2 hours` gave today's date, and the time was left out of `today in 3 minutes` ([#40](https://github.com/Amato21/nldates-revived/issues/40)).
- Phrases containing "next" were mistaken for "next week" and inserted seven links, e.g. `le mois prochain` or `vendredi prochain à 15h`.
- Weekday ranges in Japanese, Korean, Portuguese, Russian and Ukrainian.
- `le 15 du mois prochain` added `00:00` to the date.
- `in 2 Monaten` on a 29 December gave 1 March instead of 28 February.
- The `+15 minutes` / `-1 hour` "Time:" suggestions inserted the current time in French, Spanish, German, Portuguese, Japanese, Chinese and Korean.
- `@next <weekday>` and `@this <weekday>` counted weeks from Sunday whatever the **Week start** setting said. With weeks starting on Monday, `@next Saturday` typed on a Sunday skipped a week, `@next Sunday` gave the Sunday of the current week, and `@this Sunday` gave a date in the past. "next" now always means that day in the following week, and "this" that day in the current week, in every language that recognizes the phrase.
- `@samedi dernier` ("last Saturday") in French — and the same construction in Spanish, Italian, and Portuguese — resolved to the *next* Saturday instead of the previous one, the exact opposite of what it means. Root cause: our weekday-prefix regex only matched the word order "last Saturday" (modifier before the weekday); these languages postpose it instead ("Saturday" + "dernier"/"pasado"/"scorso"/"passado"), which never matched at all and silently fell through to the bare-weekday branch that ignores the modifier entirely. Fixed by adding a mirror suffix-order regex, tried as a fallback — the same prefix-or-suffix approach already used elsewhere in the parser for "last/next/this week/month/quarter/year". Also fixes the same issue for `hasTimeComponent()`, so e.g. `@samedi dernier à 15h` now keeps its time. English, German, Dutch, Russian, Ukrainian, Chinese, and Korean were already unaffected (their own word order already matched).

## [0.9.92] - 2026-11-19

### Fixed
- 0.9.91 failed Obsidian's automated plugin-review check (`obsidianmd/no-unsupported-api`, a hard error, not a warning): that check flags any *reference* to an API newer than the declared `minAppVersion` even behind a runtime `typeof` guard with a working fallback — it doesn't recognize the guard as making the reference safe. 0.9.91's `getLanguage()` (Obsidian 1.8.7+) and `ButtonComponent.setDestructive()` (Obsidian 1.13.0+) usage both tripped it. Reverted both back to how they worked before 0.9.91 — `localStorage.getItem("language")` for UI-language detection, and the deprecated-but-still-functional `ButtonComponent.setWarning()` — which only triggers lower-severity, non-blocking recommendations instead of a review-failing error. Raising `minAppVersion` to 1.13.0 to use these properly would cut off every Obsidian install older than that, just to silence a cosmetic recommendation; not a good trade. 0.9.91's other, unrelated fixes (the `moment` devDependency bump, the unhandled-promise and untyped-call fixes) are unaffected and kept.

### Known limitations
- The date autosuggest doesn't trigger inside Obsidian's visual **Properties** panel (the boxed Text/List/Date/etc. fields shown for frontmatter by default in Live Preview). That panel's fields are separate native `<input>` elements, not part of the CodeMirror editor our `EditorSuggest` is registered against — Obsidian exposes no public API to attach an autosuggest to them (the only known route is an undocumented internal, `metadataTypeManager.registeredTypeWidgets`, used by a couple of advanced frontmatter plugins at the cost of being liable to break on any Obsidian update — not something built on here without being able to verify it against a real Obsidian install). **Workaround:** Settings → Editor → "Properties in document" → **Source** renders frontmatter as plain YAML text in the same editor, where the autosuggest already works exactly as everywhere else. Reported in [#69](https://github.com/Amato21/nldates-revived/issues/69).

## [0.9.91] - 2026-11-17

### Fixed
- `detectUILanguage()` (added in 0.9.9) read Obsidian's interface language from `localStorage.getItem("language")` — an undocumented key that happened to work, but reading `localStorage` from a plugin at all is exactly what Obsidian's plugin review flags, read-only or not. Switched to Obsidian's own official `getLanguage()` API (added in Obsidian 1.8.7), feature-detected so it still falls back to `moment.locale()` on older Obsidian versions without raising `minAppVersion`.
- The history-manager modal's "Clear all" confirm button used the deprecated `ButtonComponent.setWarning()`; now prefers `setDestructive()` (Obsidian 1.13.0+) when available, falling back to `setWarning()` on older versions.
- `HistoryManagerModal.onOpen()` called its async `render()` without awaiting or otherwise handling it, flagged as an unhandled-promise risk; marked with `void` like the rest of the codebase already does for intentionally-unawaited calls.
- `NLDParseError`'s constructor called `Error.captureStackTrace()` without a type annotation covering it; a type-checking setup without Node's ambient types (unlike this project's own tsconfig) saw an untyped access there. Typed explicitly so it's safe either way.

### Changed
- Bumped the `moment` **devDependency** (used only for TypeScript types and local tests — the shipped plugin always uses Obsidian's own bundled `window.moment` at runtime, confirmed `main.js` contains no bundled copy of the library) from 2.30.1 to 2.31.0, clearing a flagged vulnerability advisory ([GHSA-4p3w-j4w9-5jqw](https://github.com/advisories/GHSA-4p3w-j4w9-5jqw)) that only affected the dev/build environment, never end users.

### Known limitations
- `settings.ts`'s `PluginSettingTab` doesn't yet implement `getSettingDefinitions()` (Obsidian 1.13.0's declarative settings API), so its settings won't appear in Obsidian's settings search for users on 1.13.0+. Left for a future, larger rewrite rather than bolted on here.

## [0.9.9] - 2026-11-17

### Added
- The plugin's own UI — settings tab (headings, field names/descriptions, buttons), command palette entries, the Date Picker and history-manager modals, and format-validation error messages — now automatically matches Obsidian's own interface language, with no setting of its own. Supported in all 12 languages the plugin already ships (English, French, Spanish, Italian, German, Portuguese, Dutch, Russian, Ukrainian, Japanese, Chinese (Traditional), Korean); anything else falls back to English. This is entirely separate from the **Language settings** section (which controls which languages the *parser* recognizes as input) — the two can be set independently, e.g. an English-interface user can still enable French parsing. Suggested by [@merlinuwe](https://github.com/merlinuwe) in [#61](https://github.com/Amato21/nldates-revived/issues/61).
  - Previously, format-validation error messages (e.g. "the format cannot be empty") were hardcoded in French regardless of Obsidian's language or the plugin's own English UI everywhere else — a latent inconsistency, now fixed as part of this: it defaults to English and follows the same automatic detection as everything else.
  - **Known limitation:** command palette entry names are translated once, when Obsidian starts the plugin — Obsidian's plugin API doesn't support renaming an already-registered command, so changing Obsidian's interface language mid-session only renames them after a restart (or disabling/re-enabling the plugin). The settings tab and modals pick up a language change immediately, since they're rebuilt from scratch each time they're opened.
  - **Known limitation:** Obsidian's Simplified Chinese interface (`zh`) falls back to English rather than reusing the Traditional Chinese translation (`zh-TW`) — the two scripts aren't interchangeable, and silently showing Traditional characters to a Simplified-Chinese reader isn't a safe substitute.

### Documentation
- README: documented a working **Date format** example for a German calendar-week notation (`## [KW]ww dddd, DD. MMMM yyyy, HH:mm [Uhr]` → `## KW47 Tuesday, 17. November 2026, 09:10 Uhr`), shared by [@merlinuwe](https://github.com/merlinuwe) in [#61](https://github.com/Amato21/nldates-revived/issues/61).

### Fixed
- `@next week` (and its resolved-date preview) ignored the configured **Week format** setting and always inserted the 7-day link list, even though the equivalent command already respected it. The autosuggest's insertion and preview logic each keep their own copy of the range-vs-period check that the command uses, and both copies were missing the guard added for the original Week format feature. Thanks to [@MarcoBarna](https://github.com/MarcoBarna) for reporting it and diagnosing the exact fix in [#59](https://github.com/Amato21/nldates-revived/issues/59)!
- Ambiguous day-first numeric dates (e.g. `@9.10.2026`, day ≤ 12 so a month-first reading is also plausible) resolved to the wrong date in French, Spanish, German, Portuguese, and Dutch — `@9.10.2026` (October 9th) silently became September 10th. Root cause: our chrono-node fallback preferred each locale's `createCasualConfiguration()` factory over its pre-built `.casual` instance; for these five languages, that factory-built parser's refiner pipeline merged in a spurious overlapping "9.10 as a time of day" candidate before discarding it as redundant, corrupting the correctly-parsed date underneath. Switched to preferring `.casual`, which doesn't have this problem, confirmed by directly tracing chrono-node's own parser output. Not reproducible in Russian or Ukrainian (unaffected either way) or Japanese/Chinese (neither recognizes this numeric format via chrono fallback at all). Unambiguous dates (day > 12, e.g. `@29.10.2026`) already worked correctly and are unaffected. Thanks to [@mhmmi](https://github.com/mhmmi) for reporting it in [#60](https://github.com/Amato21/nldates-revived/issues/60)!

### Known limitations
- A dotted numeric date with no year (`@1.10.`) or a 2-digit year (`@9.10.26`) still isn't recognized at all, in any of the affected languages — this is a separate, upstream chrono-node limitation (its date parser requires either a 4-digit year or a "/" separator for this format) unrelated to the ambiguous-date bug fixed above. Workaround: spell out the full 4-digit year (`@9.10.2026`), or use the written-out month name (`@9. Oktober 2026`). Tracked alongside [#60](https://github.com/Amato21/nldates-revived/issues/60).

## [0.9.85] - 2026-08-27

### Fixed
- Any date+time result with a time component (`@now`, `@in 20 minutes`, `@tomorrow at 3pm`, the "Insert the current date and time" command's replace-mode counterpart in the autosuggest, etc.) joined the date and time parts with a hardcoded single space instead of the configured **Separator** setting. Affected `parseDate()`, the parse command's replace mode, and the autosuggest's insertion and preview text. Only `getNowCommand()` (the dedicated "Insert the current date and time" command) already used the separator correctly. Thanks to [@codey-badger](https://github.com/codey-badger) for spotting and reporting it in [#56](https://github.com/Amato21/nldates-revived/issues/56)!

### Changed
- Updated `chrono-node` (our fallback parser for anything our own regex-based parsing doesn't handle) from 2.9.1 to 2.10.1. Brings upstream fixes relevant to our supported languages: French month name abbreviations and accented variants (e.g. "15 déc. 2026"), new Italian relative-time and timezone-offset support, casual-time meridiem preservation for German/French/Italian when merged with an explicit time, a Ukrainian regex compilation fix, and Chinese past-tense relative expressions (e.g. "1小时前"). Also switches DST resolution to be UTC-based instead of relying on system time. No breaking changes upstream; full test suite (723 tests) passes unchanged.

## [0.9.81] - 2026-08-02

### Fixed
- `manifest.json` declared `minAppVersion: "1.0.0"`, but the history manager's delete button (`ButtonComponent.setIcon()`/`.setTooltip()`) uses Obsidian APIs introduced in 1.1.0 — on Obsidian 1.0.x those calls would have thrown. Bumped `minAppVersion` to `1.1.0` to match what's actually used. Present since 0.9.71 (when the history manager was added) but only caught now, via the `obsidianmd/no-unsupported-api` check.

## [0.9.8] - 2026-08-01

### Added
- The autosuggest dropdown now shows a preview of the resolved date/time next to each suggestion (e.g. `Next Monday` — `2025-01-06`), so you can see what will actually be inserted before picking one.
- **Korean support** (partial): `오늘`/`내일`/`어제`, weekdays, `이번`/`다음`/`지난` prefixes, and suffix-style relative expressions (`3일 후`, `2주 전`). Vocabulary based on [CreamNuts' nldates-obsidian-korean](https://github.com/CreamNuts/nldates-obsidian-korean) (MIT), with thanks. Like the other partially-supported languages, chrono-node has no Korean parser to fall back on, so some combined phrasings (weekday + specific time, date ranges) aren't recognized yet — tracked in [#40](https://github.com/Amato21/nldates-revived/issues/40).
- **Periodic-note formats**: optional `weekFormat`/`monthFormat`/`quarterFormat`/`yearFormat` settings (Settings → Periodic notes), each empty/disabled by default. When set, an expression that resolves to a whole period instead of a single day — `@next week`, `@this quarter`, `@Q3`, `@Q3 2026`, `@2026-W02` — uses that format (e.g. `GGGG-[W]WW`, `YYYY-[Q]Q`) instead of the daily Date format, for linking to weekly/monthly/quarterly/yearly notes (e.g. with the Periodic Notes plugin). Recognized in all 12 supported languages (`@next week`/`@semaine prochaine`/`@来週`/`@다음 주`/etc.). Leaving a field empty keeps the existing behavior unchanged, including `@next week`'s current behavior of inserting a link for every day of the week. Closes [#49](https://github.com/Amato21/nldates-revived/issues/49).

### Fixed
- Date Picker: picking a date via the calendar grid or a quick-select button (Today/Tomorrow/Next week/...) always inserted `12:00` as the time, regardless of what was actually selected. The modal was reformatting the selection down to a bare date string and re-parsing it through the NLP engine to build the preview/output, which discarded the actual time and let chrono-node's "no time specified" default (noon) leak through. Quick-select buttons had a related issue: they carried the real current wall-clock time instead of a clean date.
- Dutch: `next`/`last` were missing the neuter grammatical forms ("volgend"/"vorig", no final "-e") needed before neuter nouns like "jaar" and the newly-added "kwartaal" — only the common-gender forms ("volgende"/"vorige", used correctly before "week"/"maand") were recognized, so phrases like "volgend jaar" didn't parse as a relative expression.

### Changed
- Date Picker no longer deals with time at all — it's a date picker. Previously, picking a date always carried *some* time value (the real current wall-clock time), with no way to control or clear it. Rather than adding a settings menu to make that time optional, the modal now always produces a plain date, even if the manual input field is used to type a phrase that includes a time (e.g. "today at 3pm"). The default format changed from `YYYY-MM-DD HH:mm` to `YYYY-MM-DD` accordingly. For dates that do need a specific time, use the "Insert the current date and time" command or type a full expression into the autosuggest instead.

## [0.9.71] - 2026-07-17

### Added
- Autosuggest now tolerates a small typo (a wrong, missing, or transposed letter) when typing today/tomorrow/yesterday, a weekday's full name, or a history/context suggestion, instead of showing no suggestions at all. Verified across every Latin- and Cyrillic-script supported language; Japanese and Chinese are unaffected by design, since their short CJK words aren't typed letter-by-letter.
- Settings → Smart suggestions → **Manage history**: view your suggestion history (most relevant first) and remove individual entries, or clear the whole history at once.

### Fixed
- Combining a day keyword with a relative time expression (e.g. `@today in 3 minutes`, `@aujourd'hui dans 3 minutes`) resolved to the right date but the *current* time instead of the requested offset — chrono-node returns multiple disjoint matches for this kind of input, and only the first one was ever considered. Reported and reproduced in both English and French.
- `getWordBoundaries()` (used by every parse command invoked with no text selected) crashed when the cursor sat on an empty line or between non-word characters.
- A corrupted `history.json` (interrupted write, sync conflict) was silently wiped with no logging.
- Ordinal-only dates like `@15th` resolved to the wrong month (and sometimes the wrong year) due to a 0-indexed/1-indexed mismatch between moment.js and chrono-node.
- `@adesso` (Italian "now") and `@現在`/`@现在` (Chinese "now") weren't recognized as carrying a time component, for any language whose translation lists multiple variants.
- The "failed to initialize with selected languages" and "critical parser error" notifications never actually displayed (they called a non-existent Obsidian API).
- The autosuggest popup could return zero suggestions for Chinese input containing the character "下" (e.g. 下午, 下雨) due to an unanchored regex matching mid-word.
- Selecting a "Time:" suggestion inserted a truncated or garbled result for French, Italian, Japanese, Russian, Ukrainian, and Chinese (hardcoded English-only string length).
- Clearing the "Trigger phrase" setting made the autosuggest popup fire on nearly every keystroke; the field now rejects an empty value.
- The Date Picker's manual text input overwrote itself while the user was still typing, whenever the partial text already parsed to a valid date.
- The cursor could land in the wrong position after a parse command run with no selection and the cursor mid-word.
- `ContextAnalyzer`: multi-word context suggestions (e.g. "next Friday") had their second word forcibly lowercased ("Next friday").
- `ContextAnalyzer`: editing text near the cursor without moving to a different line could serve a stale cached suggestion for up to 5 seconds.
- `HistoryManager`: multi-word history-based suggestions had the same lowercasing bug as `ContextAnalyzer`.
- <kbd>Shift</kbd>+select ("keep text as alias") used the suggestion's dictionary casing instead of what the user actually typed (e.g. French `@demain` → alias "Demain" instead of "demain").

### Changed
- History-based suggestions are now ranked by frequency weighted by recency (a 30-day half-life) instead of raw lifetime count, so a suggestion used heavily months ago no longer permanently outranks one used a few times this week. Existing `history.json` files are migrated automatically.
- Improved internal type safety across language dictionaries and context caching (no user-facing behavior change).

### Known limitations
- Combining a day keyword with a relative time (e.g. `@today in 3 minutes`) doesn't advance the time in Portuguese, Japanese, or Chinese — chrono-node's own parser for these three locales drops the relative-time portion of the phrase entirely, so there's nothing for the fix above to pick between. Standalone `@in 3 minutes` (no day keyword) already works correctly in every language. Tracked in [#40](https://github.com/Amato21/nldates-revived/issues/40).

## [0.9.7] - 2026-07-17

### Fixed
- `@now`, `@in 20 minutes`, and other expressions relative to the current instant were getting cached for a whole day, causing them to return the same stale timestamp on every call after the first. Thanks to [@raeglan](https://github.com/raeglan) for the report!
- Removed leftover ES5 transpilation helpers (`__awaiter`, `__generator`, `__spreadArray`) from the build output by targeting ES2020.

## [0.9.6] - 2026-07-11

### Fixed
- Removed a regex lookbehind that isn't supported on iOS/Safari before 16.4, which could break date detection on older devices.
- Replaced runtime `<style>` element injection in the date picker with a proper `styles.css` file, per Obsidian's plugin guidelines.
- Fixed dark-mode/theme detection to use `activeDocument` for compatibility with pop-out windows.

## [0.9.5] - 2026-07-11

### Added
- **Past time expressions** in all 11 supported languages: `@il y a 3 min`, `@3 minutes ago`, `@vor 2 Stunden`, `@hace 5 minutos`. Suggestions now include past expressions alongside future ones.
- **Smart date formatting:** short relative expressions for today (e.g. `@in 15 min`, `@in 2 hours`) now display only the time (e.g. `14:30`) instead of the full `[[2024-01-15]] 14:30`.
- **Complex date expressions:** ordinal dates (`@the 15th of next month`), last day of month (`@last day of month`), and first/last weekday of month (`@first Monday of month`), all multilingual.
- Input sanitization, format validation with live preview, and URI parameter validation.
- Complete JSDoc + `API.md` developer documentation.

## [0.9.0] - 2026-01-05

### Added
- **Complete multilingual engine:** English, French, German, Japanese, Dutch, Portuguese, Spanish, Italian, Russian, Ukrainian, and Chinese (Traditional and Simplified), with dynamically generated regex from translations.
- **Advanced relative dates:** combined durations (`@in 2 weeks and 3 days`), weekday with time (`@next Monday at 3pm`), date ranges (`@from Monday to Friday`), and week ranges (`@next week`).
- **Smart contextual suggestions:** history-based suggestions and document-context-aware date detection, toggleable individually in settings.

## [0.8.0] - 2025-12-30

### Added
- **Multilingual support:** English, French, German, Japanese, Dutch, and Portuguese. Major contributions by [@RensOliemans](https://github.com/RensOliemans).
- **Smart time parsing:** detects whether a parsed expression includes a time component.
- **Hybrid links:** dates without a time produce `[[2024-12-30]]`; dates with a time produce `[[2024-12-30]] 23:45` instead of embedding the time in the link itself.

### Fixed
- Command palette commands (e.g. "Parse natural language date") now work correctly with selected text.
