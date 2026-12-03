/* Built-in TOPIK I past papers: official answer keys (정답) and points (배점).
 * In the app, questions 1–30 are listening and 31–70 reading
 * (the official key numbers reading 1–40). */
window.BUILTIN_EXAMS = [
  {
    id: 'topik35b',
    title: 'TOPIK I · 35th exam (B booklet)',
    note: 'Use the 35th TOPIK I B-type booklet (B형) and its listening MP3.',
    key: [
      // listening 1–30
      3, 2, 1, 2, 1, 2, 2, 4, 3, 4, 1, 4, 3, 4, 1,
      3, 3, 4, 3, 2, 2, 2, 1, 1, 4, 4, 1, 3, 1, 2,
      // reading 31–70 (official 1–40)
      3, 4, 1, 4, 1, 3, 3, 1, 1, 3, 2, 4, 1, 2, 2, 4, 3, 3, 2, 4,
      1, 2, 4, 3, 3, 2, 4, 2, 2, 3, 1, 1, 4, 4, 2, 3, 1, 3, 4, 1,
    ],
    points: [
      4, 4, 3, 3, 4, 3, 3, 3, 3, 4, 3, 3, 4, 3, 4,
      4, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4, 3, 4, 3, 4,
      2, 2, 2, 2, 2, 2, 3, 3, 2, 3, 3, 3, 3, 2, 3, 3, 3, 2, 2, 2,
      3, 2, 2, 3, 2, 3, 2, 3, 2, 3, 2, 2, 2, 3, 2, 3, 3, 3, 3, 3,
    ],
  },
];
if (typeof module !== 'undefined' && module.exports) module.exports = window.BUILTIN_EXAMS;
