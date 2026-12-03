/* Korean verb / adjective conjugation (polite speech forms used at TOPIK I level).
 * type: 'reg' | 'ㅂ' | 'ㄷ' | 'ㅅ' | 'ㅎ' | '르' — irregular class (ㅡ and ㄹ stems are detected automatically)
 * hon: special honorific stem (e.g. 먹다 → 드시다)
 */
(function (root) {
  'use strict';
  const H = (typeof module !== 'undefined' && module.exports) ? require('./hangul.js') : root.Hangul;
  const dec = s => H.decompose(s);
  const comp = (c, v, j) => H.compose(c, v, j || '');
  const last = s => s[s.length - 1];
  const init = s => s.slice(0, -1);
  const withJong = (syl, j) => { const d = dec(syl); return comp(d.cho, d.jung, j); };
  const BRIGHT = ['ㅏ', 'ㅑ', 'ㅗ'];

  function stemOf(base) { return base.replace(/다$/, ''); }

  /** The -아/어 form (e.g. 가, 먹어, 해, 마셔, 더워, 들어, 몰라, 바빠) */
  function aeo(base, type) {
    type = type || 'reg';
    const stem = stemOf(base);
    if (stem === '이') return '이어';
    if (/하$/.test(stem)) return init(stem) + '해';
    const L = dec(last(stem));
    const prevBright = stem.length > 1 ? BRIGHT.includes(dec(stem[stem.length - 2]).jung) : false;
    if (type === 'ㅂ' && L.jong === 'ㅂ') {
      const s = init(stem) + comp(L.cho, L.jung);
      return (base === '돕다' || base === '곱다') ? s.slice(0, -1) + withJong(last(s), '') + '와' : s + '워';
    }
    if (type === 'ㄷ' && L.jong === 'ㄷ') return init(stem) + comp(L.cho, L.jung, 'ㄹ') + (BRIGHT.includes(L.jung) ? '아' : '어');
    if (type === 'ㅅ' && L.jong === 'ㅅ') return init(stem) + comp(L.cho, L.jung) + (BRIGHT.includes(L.jung) ? '아' : '어');
    if (type === 'ㅎ' && L.jong === 'ㅎ') {
      const v = L.jung === 'ㅑ' ? 'ㅒ' : 'ㅐ';
      return init(stem) + comp(L.cho, v);
    }
    if (type === '르' && L.cho === 'ㄹ' && L.jung === 'ㅡ' && !L.jong) {
      const P = dec(stem[stem.length - 2]);
      return stem.slice(0, -2) + comp(P.cho, P.jung, 'ㄹ') + (BRIGHT.includes(P.jung) ? '라' : '러');
    }
    if (L.jong) return stem + (BRIGHT.includes(L.jung) ? '아' : '어');
    // vowel-final stems: contraction
    const pre = init(stem);
    switch (L.jung) {
      case 'ㅏ': case 'ㅓ': case 'ㅕ': case 'ㅐ': case 'ㅔ': return stem;
      case 'ㅗ': return pre + comp(L.cho, 'ㅘ');
      case 'ㅜ': return pre + comp(L.cho, 'ㅝ');
      case 'ㅣ': return pre + comp(L.cho, 'ㅕ');
      case 'ㅚ': return pre + comp(L.cho, 'ㅙ');
      case 'ㅡ': return pre + comp(L.cho, stem.length > 1 && prevBright ? 'ㅏ' : 'ㅓ');
      default: return stem + '어';
    }
  }

  /** Attach an ending that starts with (으): kind 'syl' (e.g. 세요, 면, 니까) or a final jamo ('ㄹ', 'ㄴ', 'ㅂ') */
  function eu(base, type, ending) {
    type = type || 'reg';
    const stem = stemOf(base);
    const L = dec(last(stem));
    const isJamo = /^[ㄱ-ㅎ]$/.test(ending[0]);
    const addJamo = (s, j, rest) => init(s) + withJong(last(s), j) + rest;
    // ㄹ-stems: ㄹ drops before ㄴ ㅂ ㅅ (and before (으)ㄹ the ㄹ just stays)
    if (L.jong === 'ㄹ' && type !== 'ㄷ') {
      const bare = init(stem) + comp(L.cho, L.jung);
      if (isJamo) {
        if (ending[0] === 'ㄹ') return stem + ending.slice(1);
        return addJamo(bare, ending[0], ending.slice(1));
      }
      if (/^[세시셨니]/.test(ending)) return bare + ending; // 사세요, 사시, 사셨어요, 사니까
      return stem + ending; // 살면
    }
    let s = stem, needEu = !!L.jong;
    if (type === 'ㅂ' && L.jong === 'ㅂ') { s = init(stem) + comp(L.cho, L.jung) + '우'; needEu = false; }
    else if (type === 'ㄷ' && L.jong === 'ㄷ') { s = init(stem) + comp(L.cho, L.jung, 'ㄹ'); needEu = true; }
    else if (type === 'ㅅ' && L.jong === 'ㅅ') { s = init(stem) + comp(L.cho, L.jung); needEu = true; }
    else if (type === 'ㅎ' && L.jong === 'ㅎ') { s = init(stem) + comp(L.cho, L.jung); needEu = false; }
    if (needEu) s += '으';
    return isJamo ? addJamo(s, ending[0], ending.slice(1)) : s + ending;
  }

  function dropL(base) {
    const stem = stemOf(base), L = dec(last(stem));
    return L.jong === 'ㄹ' ? init(stem) + comp(L.cho, L.jung) : stem;
  }

  function formal(base, type) {
    const stem = stemOf(base);
    const L = dec(last(stem));
    if (L.jong === 'ㄹ') return init(stem) + comp(L.cho, L.jung, 'ㅂ') + '니다';
    if (!L.jong) return init(stem) + withJong(last(stem), 'ㅂ') + '니다';
    return stem + '습니다';
  }

  const FORMS = {
    present: { label: 'polite present (-아요/어요)', f: (b, t) => b === '이다' ? '이에요' : aeo(b, t) + '요' },
    past: { label: 'past (-았어요/었어요)', f: (b, t) => { const a = b === '이다' ? '이었' : aeo(b, t); return b === '이다' ? '이었어요' : init(a) + withJong(last(a), 'ㅆ') + '어요'; } },
    formal: { label: 'formal (-ㅂ니다/습니다)', f: (b, t) => formal(b, t) },
    formalPast: { label: 'formal past (-았습니다/었습니다)', f: (b, t) => { const a = aeo(b, t); return init(a) + withJong(last(a), 'ㅆ') + '습니다'; } },
    hon: { label: 'polite request / honorific (-(으)세요)', f: (b, t, v) => v && v.hon ? v.hon : eu(b, t, '세요') },
    future: { label: 'future (-(으)ㄹ 거예요)', f: (b, t) => eu(b, t, 'ㄹ') + ' 거예요' },
    want: { label: 'want to (-고 싶어요)', f: b => stemOf(b) + '고 싶어요' },
    neg: { label: 'negative (-지 않아요)', f: b => stemOf(b) + '지 않아요' },
    and: { label: 'and (-고)', f: b => stemOf(b) + '고' },
    but: { label: 'but (-지만)', f: b => stemOf(b) + '지만' },
    so: { label: 'so / because (-아서/어서)', f: (b, t) => b === '이다' ? '이라서' : aeo(b, t) + '서' },
    if: { label: 'if (-(으)면)', f: (b, t) => eu(b, t, '면') },
    since: { label: 'because (-(으)니까)', f: (b, t) => eu(b, t, '니까') },
    please: { label: 'please do (for me) (-아/어 주세요)', f: (b, t) => aeo(b, t) + ' 주세요' },
    must: { label: 'have to (-아야/어야 해요)', f: (b, t) => aeo(b, t) + '야 해요' },
    may: { label: 'may (-아도/어도 돼요)', f: (b, t) => aeo(b, t) + '도 돼요' },
    can: { label: 'can (-(으)ㄹ 수 있어요)', f: (b, t) => eu(b, t, 'ㄹ') + ' 수 있어요' },
    shall: { label: 'shall we? (-(으)ㄹ까요?)', f: (b, t) => eu(b, t, 'ㄹ') + '까요?' },
    lets: { label: 'let’s (-(으)ㅂ시다)', f: (b, t) => eu(b, t, 'ㅂ') + '시다' },
    will: { label: 'I will (promise) (-(으)ㄹ게요)', f: (b, t) => eu(b, t, 'ㄹ') + '게요' },
    try: { label: 'try doing (-아/어 봐요)', f: (b, t) => aeo(b, t) + ' 봐요' },
    ing: { label: 'is doing (-고 있어요)', f: b => stemOf(b) + '고 있어요' },
    modPresent: { label: 'noun modifier, verb now (-는)', f: (b, t) => { const s = stemOf(b), L = dec(last(s)); return L.jong === 'ㄹ' ? init(s) + comp(L.cho, L.jung) + '는' : s + '는'; } },
    modAdj: { label: 'noun modifier, adjective (-(으)ㄴ)', f: (b, t) => eu(b, t, 'ㄴ') },
    modPast: { label: 'noun modifier, verb past (-(으)ㄴ)', f: (b, t) => eu(b, t, 'ㄴ') },
    modFuture: { label: 'noun modifier, future (-(으)ㄹ)', f: (b, t) => eu(b, t, 'ㄹ') },
    honPast: { label: 'honorific past (-(으)셨어요)', f: (b, t, v) => v && v.honPast ? v.honPast : eu(b, t, '셨어요') },
    intend: { label: 'plan to (-(으)려고 해요)', f: (b, t) => eu(b, t, '려고 해요') },
    purpose: { label: 'go in order to (-(으)러 가요)', f: (b, t) => eu(b, t, '러 가요') },
    bgV: { label: 'background, verb (-는데)', f: b => dropL(b) + '는데' },
    bgA: { label: 'background, adjective (-(으)ㄴ데)', f: (b, t) => eu(b, t, 'ㄴ데') },
    or: { label: 'or (-거나)', f: b => stemOf(b) + '거나' },
    mustNot: { label: 'must not (-(으)면 안 돼요)', f: (b, t) => eu(b, t, '면 안 돼요') },
    dont: { label: 'please don’t (-지 마세요)', f: b => stemOf(b) + '지 마세요' },
    knowHow: { label: 'know how to (-(으)ㄹ 줄 알아요)', f: (b, t) => eu(b, t, 'ㄹ') + ' 줄 알아요' },
    ever: { label: 'have done before (-(으)ㄴ 적이 있어요)', f: (b, t) => eu(b, t, 'ㄴ') + ' 적이 있어요' },
    before: { label: 'before doing (-기 전에)', f: b => stemOf(b) + '기 전에' },
    after: { label: 'after doing (-(으)ㄴ 후에)', f: (b, t) => eu(b, t, 'ㄴ') + ' 후에' },
    when: { label: 'when (-(으)ㄹ 때)', f: (b, t) => eu(b, t, 'ㄹ') + ' 때' },
    exclaim: { label: 'oh, …! (-네요)', f: b => dropL(b) + '네요' },
    adverb: { label: 'adverb (-게)', f: b => stemOf(b) + '게' },
  };

  function conjugate(base, form, type, verb) {
    const F = FORMS[form];
    if (!F) throw new Error('unknown form ' + form);
    return F.f(base, type || 'reg', verb);
  }

  /** Plausible wrong answers for drills */
  function wrongForms(base, form, type, verb) {
    const right = conjugate(base, form, type, verb);
    const out = new Set();
    if (type && type !== 'reg') out.add(conjugate(base, form, 'reg'));
    // flip vowel harmony
    out.add(right.replace(/아(요|서|야|도| 주세요| 봐요)/, '어$1').replace(/어(요|서|야|도| 주세요| 봐요)/, '아$1'));
    // (으) confusion
    if (right.includes('으')) out.add(right.replace('으', ''));
    else { const s = stemOf(base); out.add(s + (right.slice(s.length).startsWith('세') ? '으' : '') + right.slice(s.length)); }
    // neighbouring forms
    const neighbours = { present: ['past', 'formal'], past: ['present', 'future'], formal: ['present', 'formalPast'], future: ['present', 'past'],
      hon: ['present'], so: ['and', 'if'], if: ['so', 'since'], since: ['so', 'if'], must: ['may'], may: ['must'], can: ['future'],
      modPresent: ['modPast', 'modFuture'], modPast: ['modPresent', 'modFuture'], modFuture: ['modPresent', 'modPast'], modAdj: ['modPresent'] };
    (neighbours[form] || ['present']).forEach(n => out.add(conjugate(base, n, type, verb)));
    out.delete(right);
    return Array.from(out).filter(x => x && !/[ㄱ-ㅎㅏ-ㅣ]/.test(x));
  }

  const api = { stemOf, aeo, eu, formal, conjugate, wrongForms, FORMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Conj = api;
})(typeof window !== 'undefined' ? window : this);
