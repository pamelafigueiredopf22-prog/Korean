# 한국어 두 길 · Korean, two paths

A Korean learning app with two ways to learn, plus an exam mode:

- **📖 The Book**: 20 chapters that go step by step from Hangul and pronunciation rules to the grammar and vocabulary of **TOPIK I (levels 1–2, about A1–A2)**, like a textbook. Each chapter ends with a **Review Room** where you can practise as often as you like. It uses spaced repetition, so the things you get wrong come back sooner.
- **🎭 Live It**: role-play scenes (meeting someone, a café, a convenience store). Each scene unlocks once you've learned what it needs. You can type, tap a suggestion or speak, and 💡 Help gives you more support each time you tap it.

- **📝 Exam**: sit a real TOPIK I past paper (from [topik.go.kr](https://www.topik.go.kr), 학습자료 → 기출문제) with the app as your answer sheet. It times the listening section (40 min) and the reading section (60 min), marks you against the official answer key, and tells you your score out of 200: 80+ is level 1, 140+ is level 2. Attach the question booklet (PDF) and it opens next to the answer sheet; the file stays on your device and is never uploaded.

You don't need a Korean keyboard: type in **romanization** (`annyeonghaseyo` → 안녕하세요), or use the built-in **Hangul keyboard** (the 한 button).

## Run it
It's a static site with no build step. Open `index.html`, or serve the folder:

```
python3 -m http.server 8000   # then open http://localhost:8000
```

Audio uses the device's Korean text-to-speech voice. The microphone uses the browser's speech recognition (Chrome or Safari).

## Structure
| File | What |
|---|---|
| `js/hangul.js` | Hangul engine: syllable building, romanization → Hangul, pronunciation rules (표준 발음법), Revised Romanization, answer checking |
| `js/content-book.js` | Chapters 1–5: Hangul, pronunciation, first phrases |
| `js/book-kit.js` | Helpers for writing chapters, and the step that turns each chapter's verb list into conjugation drills |
| `js/book-a1.js`, `js/book-a2a.js`, `js/book-a2b.js` | Chapters 6–20: sentences, particles, numbers, time, tenses, negation, honorifics, irregular verbs, connectors, requests, modifiers, everyday topics, the TOPIK I format |
| `js/conjugate.js` | Verb and adjective conjugation (regular, ㅂ ㄷ ㅅ ㅎ 르 ㅡ ㄹ irregulars), with plausible wrong answers for drills |
| `js/content-scenes.js` | Role-play scenes (branching scripts): first meeting, café, convenience store |
| `js/scenes-a2.js` | More scenes for chapters 9–20: family, restaurant, shopping, doctor, directions, weekend plans, phone call |
| `js/speech.js` | Text-to-speech and speech recognition |
| `js/app.js` | App: router, Book, Review Room, Live It, Exam, keyboard |
| `js/booklet.js` | Attach an exam's question booklet (PDF) from your device; it's kept only in this browser and shown beside the answer sheet |
| `vendor/pdfjs/` | [pdf.js](https://mozilla.github.io/pdf.js/) 3.11.174 (Apache-2.0), used to display booklets |
| `js/exams.js` | Built-in past papers: official answer keys and points (TOPIK I 35th, B booklet) |
| `tests/` | `node tests/hangul.test.js`, `node tests/conj.test.js`, `node tests/content.test.js`, `node tests/exams.test.js` |

## Accuracy
- Pronunciation follows the National Institute of Korean Language's **Standard Pronunciation** rules (표준 발음법).
- Romanization follows the **Revised Romanization of Korean** (국어의 로마자 표기법). The engine is tested against the official examples.
- `tests/content.test.js` checks every pronunciation shown in the Book against the engine. It also checks that every hint answer in the scenes is accepted, and that every "wrong" answer is rejected.
- `tests/conj.test.js` checks the conjugation engine against a hand-written table of standard forms.
- `tests/content.test.js` also checks every fill-in-the-blank exercise (one blank, distinct wrong options, romanized answers accepted) and every generated conjugation drill.
- Run `node tests/content.test.js --list` to print every Korean string with its romanization and pronunciation for proofreading.
