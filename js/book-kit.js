/* Helpers for writing chapters compactly. */
window.KIT = {
  words: (ch, list) => list.map(([ko, en]) => ({ id: `${ch}-w-${ko}`, kind: 'word', ko, en })),
  phrases: (ch, list) => list.map(([ko, en]) => ({ id: `${ch}-s-${ko}`, kind: 'phrase', ko, en })),
  /** [sentence with __, answer, [wrong options], English] */
  fills: (ch, list) => list.map(([ko, answer, wrong, en, explain], i) => ({ id: `${ch}-f-${i}`, kind: 'fill', ko, answer, wrong, en, explain, full: ko.replace('__', answer) })),
  /** [dictionary form, English, irregular type, extra] */
  verbs: list => list.map(([base, en, type, extra]) => Object.assign({ base, en, type: type || 'reg' }, extra || {})),
  /** turns [[ko, en], ...] into a phrases block */
  ex: list => ({ t: 'phrases', items: list.map(([ko, en]) => ({ ko, en })) }),
};

/** Forms an adjective can't take, and forms only adjectives take */
KIT.VERB_ONLY = ['lets', 'shall', 'will', 'intend', 'purpose', 'please', 'modPresent', 'modPast', 'ing', 'bgV', 'try', 'dont', 'mustNot', 'may', 'must', 'can', 'knowHow', 'ever', 'before', 'after', 'want', 'hon', 'honPast'];
KIT.ADJ_ONLY = ['modAdj', 'bgA', 'adverb'];
KIT.formOk = (v, form) => {
  if (v.adj && KIT.VERB_ONLY.includes(form)) return false;
  if (!v.adj && KIT.ADJ_ONLY.includes(form)) return false;
  // 맛있다 / 재미있다 take -는 / -는데, not -(으)ㄴ
  if (/[있없]다$/.test(v.base) && ['modAdj', 'bgA'].includes(form)) return false;
  // 가러 가요 / 오러 가요 aren't said
  if (form === 'purpose' && /^(가|오)다$/.test(v.base)) return false;
  if (form === 'try' && v.base === '보다') return false; // 봐 봐요 is slangy
  return true;
};
/** A global registry of every verb in the book, by dictionary form */
KIT.verbIndex = book => {
  const idx = {};
  book.forEach(ch => (ch.verbs || []).forEach(v => { if (!idx[v.base]) idx[v.base] = v; }));
  return idx;
};
/** Adds a 'conj' drill item for every verb × drill form of each chapter (run once, after all chapters load). */
KIT.expand = (book, Conj) => {
  book.forEach(ch => {
    if (!ch.verbs || !ch.drills || ch._expanded) return;
    ch._expanded = true;
    ch.verbs.forEach(v => ch.drills.forEach(form => {
      if (!KIT.formOk(v, form)) return;
      const answer = Conj.conjugate(v.base, form, v.type, v);
      ch.items.push({ id: `${ch.id}-c-${v.base}-${form}`, kind: 'conj', base: v.base, form, type: v.type, verb: v,
        ko: answer, en: `${v.base} (${v.en}) → ${Conj.FORMS[form].label}`, label: Conj.FORMS[form].label });
    }));
  });
};
