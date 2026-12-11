/* 한국어 두 길 — main app */
(function () {
  'use strict';
  const H = window.Hangul, S = window.Speech, BOOK = window.BOOK, SCENES = window.SCENES, C = window.Conj;
  // turn each chapter's verb list into conjugation drills
  KIT.expand(BOOK, C);
  const VERBS = KIT.verbIndex(BOOK);

  // ===========================================================================
  // Storage
  const KEY = 'korean-two-paths-v1';
  const DEFAULT = {
    lessons: {}, srs: {}, best: {}, scenes: {}, exams: [],
    settings: { nameKo: '', countryKo: '', romaji: 'show', rate: 0.9, unlockAll: false, mic: true },
    streak: { last: null, count: 0 },
  };
  let state;
  try { state = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch (e) { state = JSON.parse(JSON.stringify(DEFAULT)); }
  state.settings = Object.assign({}, DEFAULT.settings, state.settings || {});
  if (!Array.isArray(state.exams)) state.exams = [];
  // built-in past papers (official keys): add them, and keep their key/points up to date
  (window.BUILTIN_EXAMS || []).forEach(b => {
    let e = state.exams.find(x => x.id === b.id);
    if (!e) { e = { id: b.id, attempts: [], draft: null }; state.exams.unshift(e); }
    Object.assign(e, { title: b.title, note: b.note, key: b.key.slice(), points: b.points.slice(), builtin: true });
  });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } };
  S.rate = state.settings.rate;

  const todayStr = () => new Date().toISOString().slice(0, 10);
  function bumpStreak() {
    const t = todayStr(), s = state.streak;
    if (s.last === t) return;
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    s.count = s.last === y ? s.count + 1 : 1;
    s.last = t; save();
  }

  // ===========================================================================
  // Helpers
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const view = () => $('#view');

  function romClass() { return 'rom rom-' + state.settings.romaji; }
  function rom(ko, explicit) {
    if (state.settings.romaji === 'hide') return '';
    return `<span class="${romClass()}">${esc(explicit || H.romanize(ko))}</span>`;
  }
  function rich(html) {
    return html.replace(/\[\[(.+?)\]\]/g, (m, k) => `<span class="kw" data-say="${esc(k)}" title="${esc(H.romanize(k))}">${esc(k)}</span>`);
  }
  const speakBtn = (ko, extra) => `<button class="speak ${extra || ''}" data-say="${esc(ko)}" aria-label="Listen">${ICON.sound}</button>`;

  const ICON = {
    sound: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21 12 3 3.5v6.6l12 1.9-12 1.9z"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M9 21h6v-1H9v1zm3-19a7 7 0 0 0-4 12.7V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.3A7 7 0 0 0 12 2z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zm-7-2a2 2 0 0 1 4 0v2h-4V7z"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="m9 16.2-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1L11 21h4l.4-2.9a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5-2.2-1.6zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
  };

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // global: tap anything with data-say to hear it
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-say]');
    if (el && !el.disabled) { S.speak(el.dataset.say, { rate: el.dataset.rate ? +el.dataset.rate : 1 }); }
    const r = e.target.closest('.rom-tap');
    if (r) r.classList.add('revealed');
  });

  // ===========================================================================
  // Progress
  const chapterById = id => BOOK.find(c => c.id === id);
  const lessonDone = id => !!state.lessons[id];
  const chapterDone = ch => ch.lessons.every(l => lessonDone(l.id));
  function chapterUnlocked(ch) {
    if (state.settings.unlockAll) return true;
    const i = BOOK.indexOf(ch);
    return i === 0 || chapterDone(BOOK[i - 1]);
  }
  function lessonUnlocked(ch, idx) {
    if (state.settings.unlockAll) return true;
    if (!chapterUnlocked(ch)) return false;
    return idx === 0 || lessonDone(ch.lessons[idx - 1].id);
  }
  const reviewUnlocked = ch => state.settings.unlockAll || chapterDone(ch);
  const sceneUnlocked = sc => state.settings.unlockAll || sc.requires.every(id => chapterDone(chapterById(id)));
  function nextLesson() {
    for (const ch of BOOK) for (let i = 0; i < ch.lessons.length; i++) {
      if (!lessonDone(ch.lessons[i].id) && lessonUnlocked(ch, i)) return { ch, i };
    }
    return null;
  }
  const mastered = ch => (state.best[ch.id] || 0) >= 0.8;

  // spaced repetition (Leitner boxes)
  const INTERVALS = [0, 1, 2, 4, 8, 16, 32].map(d => d * 864e5);
  function grade(id, ok) {
    const r = state.srs[id] || { b: 0, due: 0, r: 0, w: 0 };
    if (ok) { r.b = Math.min(r.b + 1, INTERVALS.length - 1); r.r++; }
    else { r.b = 0; r.w++; }
    r.due = Date.now() + (ok ? INTERVALS[r.b] : 0);
    state.srs[id] = r; save();
  }
  function poolFor(chapters) {
    const out = [];
    chapters.forEach(ch => {
      ch.items.forEach(it => out.push(Object.assign({ ch: ch.id }, it)));
      (ch.quizzes || []).forEach(q => out.push(Object.assign({ ch: ch.id, kind: 'quiz' }, q)));
    });
    return out;
  }
  const isDue = id => { const r = state.srs[id]; return r && r.due <= Date.now(); };
  function dueCount() {
    const chs = BOOK.filter(chapterDone).concat(chatChapter() ? [chatChapter()] : []);
    return poolFor(chs).filter(it => isDue(it.id) && state.srs[it.id].b < 6).length;
  }

  // ===========================================================================
  // Router
  const routes = {};
  function go(hash) { location.hash = hash; }
  function render() {
    S.stopListening();
    Keyboard.hide();
    const h = location.hash.replace(/^#\/?/, '') || 'home';
    const [name, ...args] = h.split('/');
    const fn = routes[name] || routes.home;
    clearInterval(examTick);
    if (name !== 'examtake') Booklet.close();
    window.scrollTo(0, 0);
    $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === (TAB_OF[name] || 'home')));
    fn(...args);
  }
  const TAB_OF = { home: 'home', book: 'book', chapter: 'book', lesson: 'book', review: 'review', live: 'live', scene: 'live', tutor: 'live', settings: 'settings', exam: 'exam', examedit: 'exam', examtake: 'exam', examresult: 'exam' };
  window.addEventListener('hashchange', render);

  function topbar(title, backHash, opts) {
    opts = opts || {};
    return `<header class="topbar">
      ${backHash ? `<a class="iconbtn" href="#/${backHash}" aria-label="Back">${ICON.back}</a>` : '<span class="brand">한국어 <b>두 길</b></span>'}
      <div class="tb-title">${title || ''}</div>
      ${opts.right || `<a class="iconbtn" href="#/settings" aria-label="Settings">${ICON.gear}</a>`}
    </header>`;
  }

  // ===========================================================================
  // HOME
  routes.home = function () {
    const nl = nextLesson();
    const due = dueCount();
    const name = state.settings.nameKo;
    const doneLessons = Object.keys(state.lessons).length;
    const totalLessons = BOOK.reduce((n, c) => n + c.lessons.length, 0);
    const scenesDone = SCENES.filter(s => state.scenes[s.id]).length;
    view().innerHTML = topbar('', null) + `
      <section class="hero">
        <p class="eyebrow">${state.streak.count ? `🔥 ${state.streak.count}-day streak` : 'Welcome'}</p>
        <h1><span class="kw" data-say="안녕하세요">안녕하세요</span>${name ? `, <span class="kw" data-say="${esc(name)} 씨">${esc(name)} 씨</span>` : ''}!</h1>
        <p class="lede">Two ways to learn: study it like a book, then live it in real situations.</p>
      </section>
      ${nl ? `<a class="continue" href="#/lesson/${nl.ch.id}/${nl.i}">
          <span class="c-label">Continue · Chapter ${nl.ch.n}</span>
          <span class="c-title">${esc(nl.ch.lessons[nl.i].title)} <span class="c-ko">${esc(nl.ch.lessons[nl.i].ko)}</span></span>
          <span class="c-go">→</span></a>` : ''}
      <div class="paths">
        <a class="path path-book" href="#/book">
          <span class="p-glyph">책</span>
          <span class="p-name">The Book</span>
          <span class="p-desc">Grammar & pronunciation, chapter by chapter — with a Review Room at the end of each.</span>
          <span class="p-meter"><span style="width:${Math.round(100 * doneLessons / totalLessons)}%"></span></span>
          <span class="p-stat">${doneLessons} / ${totalLessons} lessons</span>
        </a>
        <a class="path path-live" href="#/live">
          <span class="p-glyph">말</span>
          <span class="p-name">Live It</span>
          <span class="p-desc">Role-play real situations. Type, tap a suggestion, or speak.</span>
          <span class="p-meter"><span style="width:${Math.round(100 * scenesDone / SCENES.length)}%"></span></span>
          <span class="p-stat">${scenesDone} / ${SCENES.length} scenes</span>
        </a>
      </div>
      <a class="daily ${due ? '' : 'quiet'}" href="#/review/all">
        <span class="d-num">${due}</span>
        <span class="d-text"><b>Daily review</b><br>${due ? `${due} card${due > 1 ? 's' : ''} ready to refresh` : 'Nothing due — practice anyway'}</span>
      </a>
      <a class="daily examcard" href="#/exam">
        <span class="d-num">시험</span>
        <span class="d-text"><b>TOPIK I practice exam</b><br>${state.exams.some(e => e.attempts.length) ? 'See your scores or take another paper' : 'Take a real past paper and see if you reach level 2 (A2)'}</span>
      </a>
      ${!S.hasKoreanVoice ? `<p class="warn">No Korean voice was found on this device, so audio may not play. See <a href="#/settings">Settings</a> for how to add one.</p>` : ''}
    `;
  };

  // ===========================================================================
  // BOOK
  routes.book = function () {
    view().innerHTML = topbar('The Book', 'home') + `
      <section class="pagehead"><p class="eyebrow">책 · The Book</p><h1>Chapters</h1>
      <p class="lede">Read each chapter in order, then practise in its Review Room as often as you like.</p></section>
      <ol class="chapters">${BOOK.map(ch => {
        const un = chapterUnlocked(ch);
        const done = ch.lessons.filter(l => lessonDone(l.id)).length;
        return `<li><a class="chapter ${un ? '' : 'locked'}" href="${un ? `#/chapter/${ch.id}` : 'javascript:void 0'}">
          <span class="ch-n">${ch.n}</span>
          <span class="ch-body"><span class="ch-title">${esc(ch.title)} <span class="ch-ko">${esc(ch.ko)}</span></span>
          <span class="ch-blurb">${esc(ch.blurb)}</span>
          <span class="ch-prog"><span class="bar"><span style="width:${100 * done / ch.lessons.length}%"></span></span>
          ${done}/${ch.lessons.length}${mastered(ch) ? ' · <b class="star">★ mastered</b>' : ''}</span></span>
          ${un ? '' : `<span class="lockic">${ICON.lock}</span>`}
        </a></li>`;
      }).join('')}
      <li class="soon">Chapters 1–20 cover the grammar and vocabulary of TOPIK I (levels 1–2, about A1–A2). Test yourself in <a href="#/exam">Exam</a>.</li></ol>`;
  };

  routes.chapter = function (id) {
    const ch = chapterById(id);
    if (!ch) return go('#/book');
    const rv = reviewUnlocked(ch);
    view().innerHTML = topbar(`Chapter ${ch.n}`, 'book') + `
      <section class="pagehead"><p class="eyebrow">Chapter ${ch.n} · ${esc(ch.ko)}</p><h1>${esc(ch.title)}</h1><p class="lede">${esc(ch.blurb)}</p></section>
      <ol class="lessons">${ch.lessons.map((l, i) => {
        const un = lessonUnlocked(ch, i), dn = lessonDone(l.id);
        return `<li><a class="lesson ${un ? '' : 'locked'} ${dn ? 'done' : ''}" href="${un ? `#/lesson/${ch.id}/${i}` : 'javascript:void 0'}">
          <span class="ls-i">${dn ? ICON.check : i + 1}</span>
          <span class="ls-t">${esc(l.title)}<span class="ls-ko">${esc(l.ko)}</span></span>
          <span class="ls-p">${un ? `${l.pages.length} pages` : ICON.lock}</span></a></li>`;
      }).join('')}</ol>
      <a class="reviewroom ${rv ? '' : 'locked'}" href="${rv ? `#/review/${ch.id}` : 'javascript:void 0'}">
        <span class="rr-icon">복습</span>
        <span class="rr-body"><b>Review Room</b><br>
        ${rv ? `Practise this chapter as much as you want.${state.best[ch.id] != null ? ` Best: ${Math.round(state.best[ch.id] * 100)}%` : ''}` : 'Finish the lessons to open the Review Room.'}</span>
        ${rv ? '<span class="c-go">→</span>' : `<span class="lockic">${ICON.lock}</span>`}
      </a>`;
  };

  // ---------------------------------------------------------------------------
  // Lesson
  routes.lesson = function (id, idx, page) {
    const ch = chapterById(id); idx = +idx || 0; page = +page || 0;
    const lesson = ch && ch.lessons[idx];
    if (!lesson) return go('#/book');
    if (!lessonUnlocked(ch, idx)) return go(`#/chapter/${ch.id}`);
    const pg = lesson.pages[page];
    const last = page === lesson.pages.length - 1;
    view().innerHTML = topbar(`${ch.n}.${idx + 1} ${esc(lesson.title)}`, `chapter/${ch.id}`) + `
      <div class="pagebar">${lesson.pages.map((_, i) => `<span class="${i <= page ? 'on' : ''}"></span>`).join('')}</div>
      <article class="page">
        <h2>${esc(pg.title)}</h2>
        ${pg.blocks.map(renderBlock).join('')}
      </article>
      <nav class="pagenav">
        ${page > 0 ? `<a class="btn ghost" href="#/lesson/${ch.id}/${idx}/${page - 1}">← Back</a>` : '<span></span>'}
        ${last ? `<button class="btn primary" id="finish">Finish lesson ✓</button>` : `<a class="btn primary" href="#/lesson/${ch.id}/${idx}/${page + 1}">Next →</a>`}
      </nav>`;
    bindChecks(view());
    const f = $('#finish');
    if (f) f.onclick = () => {
      state.lessons[lesson.id] = true; bumpStreak(); save();
      const nextIdx = idx + 1 < ch.lessons.length ? idx + 1 : null;
      view().innerHTML = topbar('', `chapter/${ch.id}`) + `
        <section class="celebrate"><div class="big">잘했어요!</div><p class="rom-under">jalhaesseoyo — well done!</p>
        <p>You finished <b>${esc(lesson.title)}</b>.</p>
        <div class="stack">
          ${nextIdx != null ? `<a class="btn primary" href="#/lesson/${ch.id}/${nextIdx}">Next lesson: ${esc(ch.lessons[nextIdx].title)} →</a>`
            : `<a class="btn primary" href="#/review/${ch.id}">Chapter done — open the Review Room →</a>`}
          <a class="btn ghost" href="#/chapter/${ch.id}">Back to chapter</a>
        </div></section>`;
      S.speak('잘했어요');
    };
  };

  function renderBlock(b) {
    switch (b.t) {
      case 'p': return `<p>${rich(b.html)}</p>`;
      case 'tip': return `<aside class="tip">${rich(b.html)}</aside>`;
      case 'letters': return `<div class="letters">${b.items.map(l => `
        <button class="letter" data-say="${esc(l.say)}">
          <span class="lg">${esc(l.ko)}</span>
          ${state.settings.romaji === 'hide' ? '' : `<span class="lr">${esc(l.rom)}</span>`}
          ${l.name ? `<span class="ln">${esc(l.name)}</span>` : ''}
          ${l.note ? `<span class="lnote">${esc(l.note)}</span>` : ''}
        </button>`).join('')}</div>`;
      case 'words': return `<ul class="words">${b.items.map(w => `
        <li data-say="${esc(w.ko)}"><span class="wk">${esc(w.ko)}</span>${w.pron ? `<span class="pron">[${esc(w.pron)}]</span>` : ''}
        ${rom(w.ko)}<span class="we">${esc(w.en)}</span>${speakBtn(w.ko, 'mini')}</li>`).join('')}</ul>`;
      case 'phrases': return `<ul class="phrases">${b.items.map(w => `
        <li data-say="${esc(w.ko)}"><div><span class="wk">${esc(w.ko)}</span>${rom(w.ko)}</div><span class="we">${esc(w.en)}</span>${speakBtn(w.ko, 'mini')}</li>`).join('')}</ul>`;
      case 'change': return `<ul class="changes">${b.items.map(w => `
        <li data-say="${esc(w.ko)}"><span class="wk">${esc(w.ko)}</span><span class="arrow">→</span><span class="pron big">[${esc(w.pron)}]</span>
        ${rom(w.ko)}<span class="we">${esc(w.note || '')}</span>${speakBtn(w.ko, 'mini')}</li>`).join('')}</ul>`;
      case 'blocks': return `<div class="anatomy">${b.items.map(x => `
        <div class="anat" data-say="${esc(x.ko)}"><span class="ag">${esc(x.ko)}</span>
        <span class="ap">${x.parts.map(p => `<span>${esc(p)}</span>`).join('<i>+</i>')}</span></div>`).join('')}</div>`;
      case 'table': return `<div class="tablewrap"><table><thead><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
        <tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${rich(esc(c))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      case 'triples': return `<div class="triples"><div class="tr-head"><span>plain</span><span>aspirated</span><span>tense</span></div>${b.items.map(row => `
        <div class="tr-row">${row.map(w => w ? `<button class="tr-cell" data-say="${esc(w.ko)}"><b>${esc(w.ko)}</b><small>${esc(w.en)}</small></button>` : '<span class="tr-cell empty">—</span>').join('')}</div>`).join('')}</div>`;
      case 'conjtable': return `<div class="tablewrap"><table class="conjtable"><thead><tr><th>verb</th>${b.forms.map(f => `<th>${esc(C.FORMS[f].label)}</th>`).join('')}</tr></thead>
        <tbody>${b.verbs.map(base => { const v = VERBS[base] || { base, type: 'reg' }; return `<tr><td><span class="kw" data-say="${esc(base)}">${esc(base)}</span>${v.en ? `<small>${esc(v.en)}</small>` : ''}</td>${b.forms.map(f => { const x = C.conjugate(base, f, v.type, v); return `<td><span class="kw" data-say="${esc(x)}">${esc(x)}</span></td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div>`;
      case 'check': return `<div class="check" data-answer="${b.answer}" data-explain="${esc(b.explain || '')}">
        <p class="cq">✏️ ${rich(esc(b.q))}</p>
        <div class="opts">${b.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        <p class="cfb"></p></div>`;
      default: return '';
    }
  }
  function bindChecks(root) {
    $$('.check', root).forEach(c => {
      const ans = +c.dataset.answer;
      $$('.opt', c).forEach(b => b.onclick = () => {
        const ok = +b.dataset.i === ans;
        $$('.opt', c).forEach(x => { x.disabled = true; if (+x.dataset.i === ans) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        $('.cfb', c).innerHTML = `<b>${ok ? 'Correct!' : 'Not quite.'}</b> ${esc(c.dataset.explain)}`;
      });
    });
  }

  // ===========================================================================
  // REVIEW
  routes.review = function (id) {
    if (!id) {
      // review tab: choose
      view().innerHTML = topbar('Review', 'home') + `
        <section class="pagehead"><p class="eyebrow">복습 · Review</p><h1>Review Rooms</h1>
        <p class="lede">The Daily review mixes cards from every finished chapter, focusing on what you’re due to forget.</p></section>
        <a class="daily" href="#/review/all"><span class="d-num">${dueCount()}</span><span class="d-text"><b>Daily review</b><br>Mixed, spaced repetition</span></a>
        <ol class="lessons">${BOOK.map(ch => {
          const un = reviewUnlocked(ch);
          return `<li><a class="lesson ${un ? '' : 'locked'}" href="${un ? `#/review/${ch.id}` : 'javascript:void 0'}">
            <span class="ls-i">${ch.n}</span><span class="ls-t">${esc(ch.title)}<span class="ls-ko">${esc(ch.ko)}</span></span>
            <span class="ls-p">${un ? (state.best[ch.id] != null ? `${Math.round(state.best[ch.id] * 100)}%${mastered(ch) ? ' ★' : ''}` : 'Start') : ICON.lock}</span></a></li>`;
        }).join('')}</ol>`;
      return;
    }
    let chapters, title, back;
    if (id === 'all') {
      chapters = BOOK.filter(chapterDone);
      if (!chapters.length) chapters = BOOK.filter(c => c.lessons.some(l => lessonDone(l.id)));
      if (!chapters.length && state.settings.unlockAll) chapters = BOOK.slice();
      if (chatChapter()) chapters = chapters.concat([chatChapter()]);
      if (!chapters.length) {
        view().innerHTML = topbar('Daily review', 'home') + `<section class="pagehead"><h1>Nothing to review yet</h1>
          <p class="lede">Finish your first chapter in the Book and its cards will appear here.</p><a class="btn primary" href="#/book">Open the Book →</a></section>`;
        return;
      }
      title = 'Daily review'; back = 'home';
    } else {
      const ch = chapterById(id);
      if (!ch || !reviewUnlocked(ch)) return go('#/book');
      chapters = [ch]; title = `Review · Ch. ${ch.n}`; back = `chapter/${ch.id}`;
    }
    runSession(buildSession(chapters, id === 'all'), { title, back, chapterId: id === 'all' ? null : id });
  };

  function buildSession(chapters, dailyMode, size) {
    size = size || 10;
    const pool = poolFor(chapters);
    const due = shuffle(pool.filter(it => isDue(it.id))).sort((a, b) => state.srs[a.id].b - state.srs[b.id].b);
    const unseen = shuffle(pool.filter(it => !state.srs[it.id]));
    const rest = shuffle(pool.filter(it => state.srs[it.id] && !isDue(it.id)));
    const order = dailyMode ? [...due, ...rest, ...unseen] : [...due, ...unseen, ...rest];
    // generated verb drills are numerous: keep them to at most 40% of a session
    const chosen = []; let nConj = 0;
    for (const it of order) {
      if (chosen.length >= size) break;
      if (it.kind === 'conj') { if (nConj >= Math.ceil(size * 0.4)) continue; nConj++; }
      chosen.push(it);
    }
    return shuffle(chosen).map(it => makeQuestion(it, pool)).filter(Boolean);
  }

  // --- question factory
  function distract(pool, item, n, keyFn) {
    const key = keyFn(item);
    // letters like ㄱ (g/k) and ㅋ (k) share a romanization: never offer an ambiguous distractor
    const clash = x => item.kind === 'letter' && ((x.accept || [x.rom]).includes(item.rom) || (item.accept || [item.rom]).includes(x.rom));
    const same = pool.filter(x => x.kind === item.kind && x.id !== item.id && keyFn(x) !== key && !clash(x));
    const seen = new Set([key]); const out = [];
    for (const x of shuffle(same)) { const k = keyFn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } if (out.length >= n) break; }
    return out;
  }
  function mc(prompt, correct, wrongs, extra) {
    const options = shuffle([correct, ...wrongs]);
    return Object.assign({ type: 'mc', prompt, options, answer: options.indexOf(correct) }, extra);
  }
  function makeQuestion(it, pool) {
    const typesFor = {
      letter: ['listen-letter', 'letter-rom', 'rom-letter', 'type-letter'],
      word: ['listen-word', 'word-meaning', 'meaning-word', 'type-heard', 'read-rom'],
      sound: ['pron-pick', 'pron-pick', 'listen-word'],
      phrase: ['phrase-meaning', 'meaning-phrase', 'build', 'type-phrase'].concat(S.canListen && state.settings.mic ? ['say'] : []),
      quiz: ['quiz'],
      fill: ['fill-mc', 'fill-mc', 'fill-type'],
      conj: ['conj-mc', 'conj-mc', 'conj-type'],
    };
    const t = pick(typesFor[it.kind] || ['quiz']);
    const base = { id: it.id, item: it };
    switch (t) {
      case 'listen-letter': {
        const w = distract(pool, it, 3, x => x.ko);
        return mc('Which letter do you hear?', it.ko, w.map(x => x.ko), Object.assign(base, { audio: it.say, big: true, reveal: it.ko }));
      }
      case 'letter-rom': {
        const w = distract(pool, it, 3, x => x.rom);
        return mc(`<span class="qbig">${esc(it.ko)}</span>How is this letter romanized?`, it.rom, w.map(x => x.rom), Object.assign(base, { audioAfter: it.say }));
      }
      case 'rom-letter': {
        const w = distract(pool, it, 3, x => x.ko);
        return mc(`Which letter is romanized <b>${esc(it.rom)}</b>?`, it.ko, w.map(x => x.ko), Object.assign(base, { big: true, audioAfter: it.say }));
      }
      case 'type-letter':
        return Object.assign(base, { type: 'type-rom', prompt: `<span class="qbig">${esc(it.ko)}</span>Type its romanization`, accept: it.accept || [it.rom], show: it.rom, audioAfter: it.say });
      case 'listen-word': {
        const w = distract(pool, it, 3, x => x.ko);
        return mc('Which word do you hear?', it.ko, w.map(x => x.ko), Object.assign(base, { audio: it.ko }));
      }
      case 'word-meaning': case 'phrase-meaning': {
        const w = distract(pool, it, 3, x => x.en);
        return mc(`<span class="qko" data-say="${esc(it.ko)}">${esc(it.ko)}</span>${rom(it.ko)}What does it mean?`, it.en, w.map(x => x.en), Object.assign(base, { audioAfter: it.ko }));
      }
      case 'meaning-word': case 'meaning-phrase': {
        const w = distract(pool, it, 3, x => x.ko);
        return mc(`How do you say <b>“${esc(it.en)}”</b>?`, it.ko, w.map(x => x.ko), Object.assign(base, { audioAfter: it.ko }));
      }
      case 'read-rom': {
        const w = distract(pool, it, 3, x => H.romanize(x.ko));
        return mc(`<span class="qko">${esc(it.ko)}</span>How is it read?`, H.romanize(it.ko), w.map(x => H.romanize(x.ko)), Object.assign(base, { audioAfter: it.ko }));
      }
      case 'type-heard':
        return Object.assign(base, { type: 'type-ko', prompt: `Type what you hear <small>(${esc(it.en)})</small>`, audio: it.ko, accept: [it.ko], strict: true });
      case 'type-phrase':
        return Object.assign(base, { type: 'type-ko', prompt: `Write in Korean: <b>“${esc(it.en)}”</b>`, accept: [it.ko], strict: false, audioAfter: it.ko });
      case 'say':
        return Object.assign(base, { type: 'say', prompt: `Say it out loud: <span class="qko">${esc(it.ko)}</span>${rom(it.ko)}<small>${esc(it.en)}</small>`, accept: [it.ko] });
      case 'build': {
        const words = it.ko.replace(/[?.!,]/g, '').split(' ');
        if (words.length < 2) { const w = distract(pool, it, 3, x => x.ko); return mc(`How do you say <b>“${esc(it.en)}”</b>?`, it.ko, w.map(x => x.ko), Object.assign(base, { audioAfter: it.ko })); }
        const extras = shuffle(pool.filter(x => x.kind === 'phrase' && x.id !== it.id).flatMap(x => x.ko.replace(/[?.!,]/g, '').split(' ')).filter(w => !words.includes(w))).slice(0, 2);
        return Object.assign(base, { type: 'build', prompt: `Build: <b>“${esc(it.en)}”</b>`, words, tiles: shuffle([...words, ...extras]), audioAfter: it.ko });
      }
      case 'pron-pick': {
        const opts = [it.pron, ...it.wrong.filter(w => w !== it.pron)].slice(0, 3);
        return mc(`<span class="qko">${esc(it.ko)}</span>${it.en ? `<small>${esc(it.en)}</small>` : ''}How is it pronounced?`, `[${it.pron}]`, opts.slice(1).map(o => `[${o}]`), Object.assign(base, { audioAfter: it.ko }));
      }
      case 'fill-mc': {
        const opts = [...new Set(it.wrong.filter(w => w !== it.answer))].slice(0, 3);
        return Object.assign(mc(`${blankSentence(it)}Choose the missing part`, it.answer, opts), base, { audioAfter: fullSentence(it), explain: it.explain });
      }
      case 'fill-type':
        return Object.assign(base, { type: 'type-ko', prompt: `${blankSentence(it)}Type the missing part`, accept: [it.answer], strict: true, audioAfter: fullSentence(it), explain: it.explain });
      case 'conj-mc': case 'conj-type': {
        const prompt = `<span class="qko" data-say="${esc(it.base)}">${esc(it.base)}</span><small>${esc(it.verb.en || '')}</small>Make the <b>${esc(it.label)}</b> form`;
        if (t === 'conj-type') return Object.assign(base, { type: 'type-ko', prompt, accept: [it.ko], strict: true, audioAfter: it.ko });
        const wrongs = C.wrongForms(it.base, it.form, it.type, it.verb);
        for (const f of ['present', 'past', 'future', 'if', 'formal']) { if (wrongs.length >= 3) break; const x = C.conjugate(it.base, f, it.type, it.verb); if (x !== it.ko && !wrongs.includes(x)) wrongs.push(x); }
        return Object.assign(mc(prompt, it.ko, shuffle(wrongs).slice(0, 3)), base, { audioAfter: it.ko });
      }
      case 'quiz': {
        const correct = it.options[it.answer];
        return Object.assign(mc(esc(it.q), correct, it.options.filter((_, i) => i !== it.answer)), base, { explain: it.explain });
      }
    }
    return null;
  }

  const fullSentence = it => it.full.replace(/\s*\(.*?\)/g, '');
  function blankSentence(it) {
    const [a, b] = it.ko.split('__');
    return `<span class="qko fillq">${esc(a)}<span class="blank">　　</span>${esc(b)}</span><small>${esc(it.en)}</small>`;
  }

  // --- session runner
  function runSession(questions, opts) {
    let i = 0, score = 0; const mistakes = [];
    const next = () => {
      if (i >= questions.length) return finish();
      showQuestion(questions[i], i, questions.length, (ok, q) => {
        grade(q.id, ok);
        if (ok) score++; else mistakes.push(q);
        i++; next();
      }, opts);
    };
    const finish = () => {
      const pct = questions.length ? score / questions.length : 0;
      if (opts.chapterId) state.best[opts.chapterId] = Math.max(state.best[opts.chapterId] || 0, pct);
      bumpStreak(); save();
      view().innerHTML = topbar(opts.title, opts.back) + `
        <section class="celebrate">
          <div class="score"><b>${score}</b>/${questions.length}</div>
          <p class="big2">${pct >= 0.9 ? '완벽해요! Perfect!' : pct >= 0.7 ? '잘했어요! Well done!' : '괜찮아요 — keep going!'}</p>
          ${mistakes.length ? `<div class="mistakes"><h3>To look at again</h3><ul>${mistakes.map(q => {
            const it = q.item.kind === 'fill' ? Object.assign({}, q.item, { ko: fullSentence(q.item) }) : q.item; return `<li data-say="${esc(it.say || it.ko || '')}"><b>${esc(it.ko || '')}</b> ${it.ko ? rom(it.ko, it.rom) : ''} <span>${esc(it.en || it.q || '')}</span></li>`;
          }).join('')}</ul></div>` : ''}
          <div class="stack"><button class="btn primary" id="again">Practise again</button>
          <a class="btn ghost" href="#/${opts.back}">Done</a></div></section>`;
      $('#again').onclick = () => render();
    };
    next();
  }

  function showQuestion(q, idx, total, done, opts) {
    view().innerHTML = topbar(opts.title, opts.back) + `
      <div class="qprogress"><span style="width:${100 * idx / total}%"></span></div>
      <section class="question">
        ${q.audio ? `<button class="bigplay" data-say="${esc(q.audio)}">${ICON.sound}<span>Play</span></button>
          <button class="slowplay" data-say="${esc(q.audio)}" data-rate="0.6">🐢 slower</button>` : ''}
        <div class="qprompt ${q.big ? 'bigopts' : ''}">${q.prompt}</div>
        <div class="qbody"></div>
        <div class="feedback"></div>
      </section>`;
    if (q.audio) setTimeout(() => S.speak(q.audio), 250);
    const body = $('.qbody'), fb = $('.feedback');
    let answered = false;
    const reveal = (ok, html) => {
      answered = true;
      fb.className = 'feedback show ' + (ok === true ? 'ok' : ok === 'close' ? 'close' : 'bad');
      const it = q.item.kind === 'fill' ? Object.assign({}, q.item, { ko: fullSentence(q.item) }) : q.item;
      const korean = it.ko && it.kind !== 'quiz' ? `<div class="fb-ko" data-say="${esc(it.say || it.ko)}">${esc(it.ko)} ${it.pron ? `<span class="pron">[${esc(it.pron)}]</span>` : ''} ${rom(it.ko, it.kind === 'letter' ? it.rom : null)} ${speakBtn(it.say || it.ko, 'mini')}</div>` : '';
      fb.innerHTML = `<p class="fb-title">${ok === true ? 'Correct! 맞아요' : ok === 'close' ? 'Almost!' : 'Not quite'}</p>${html || ''}${korean}
        ${q.explain ? `<p class="fb-ex">${esc(q.explain)}</p>` : ''}<button class="btn primary" id="cont">Continue</button>`;
      if (q.audioAfter) S.speak(q.audioAfter);
      $('#cont').onclick = () => done(ok === true, q);
      $('#cont').focus();
    };
    if (q.type === 'mc') {
      body.innerHTML = `<div class="opts ${q.big ? 'big' : ''}">${q.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>`;
      $$('.opt', body).forEach(b => b.onclick = () => {
        if (answered) return;
        const ok = +b.dataset.i === q.answer;
        $$('.opt', body).forEach(x => { x.disabled = true; if (+x.dataset.i === q.answer) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        reveal(ok);
      });
    } else if (q.type === 'type-rom') {
      body.innerHTML = `<form class="plain"><input class="txt" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. eo"><button class="btn primary">Check</button></form>`;
      const f = $('form', body), inp = $('input', body); inp.focus();
      f.onsubmit = e => {
        e.preventDefault(); if (answered || !inp.value.trim()) return;
        const ok = q.accept.includes(H.normRoman(inp.value));
        reveal(ok, ok ? '' : `<p>Answer: <b>${esc(q.show)}</b></p>`);
      };
    } else if (q.type === 'type-ko') {
      const ki = KoInput({ expected: q.accept, mic: false, placeholder: 'Type in Hangul or romanization…', onSubmit: (val) => {
        if (answered) return;
        const r = H.check(val, q.accept);
        if (r.result === 'exact') reveal(true);
        else if (r.result === 'close' && !q.strict) reveal(true, `<p>Accepted. Exact spelling: <b>${esc(q.accept[0])}</b> · ${esc(H.romanize(q.accept[0]))}</p>`);
        else if (r.result === 'close') reveal('close', `<p>Very close — check the consonants. It’s <b>${esc(q.accept[0])}</b> (${esc(H.romanize(q.accept[0]))}).</p>`);
        else reveal(false, `<p>You wrote: ${esc(H.hasLatin(val) ? H.romanToHangul(val) : val)}</p><p>Answer: <b>${esc(q.accept[0])}</b></p>`);
      } });
      body.appendChild(ki.el); ki.focus();
    } else if (q.type === 'build') {
      body.innerHTML = `<div class="buildzone" aria-live="polite"></div><div class="tiles">${q.tiles.map((t, i) => `<button class="tile" data-i="${i}">${esc(t)}</button>`).join('')}</div>
        <div class="row"><button class="btn ghost" id="clr">Clear</button><button class="btn primary" id="chk">Check</button></div>`;
      const zone = $('.buildzone', body); const chosen = [];
      const draw = () => { zone.innerHTML = chosen.map(c => `<button class="tile in" data-c="${c}">${esc(q.tiles[c])}</button>`).join('') || '<span class="ph">Tap the words in order</span>'; };
      draw();
      body.onclick = e => {
        if (answered) return;
        const t = e.target.closest('.tile');
        if (!t) return;
        if (t.classList.contains('in')) { chosen.splice(chosen.indexOf(+t.dataset.c), 1); $(`.tile[data-i="${t.dataset.c}"]`, body).disabled = false; }
        else { chosen.push(+t.dataset.i); t.disabled = true; S.speak(q.tiles[+t.dataset.i]); }
        draw();
      };
      $('#clr', body).onclick = () => { chosen.length = 0; $$('.tiles .tile', body).forEach(t => t.disabled = false); draw(); };
      $('#chk', body).onclick = () => {
        if (answered) return;
        const ok = chosen.map(c => q.tiles[c]).join(' ') === q.words.join(' ');
        reveal(ok, ok ? '' : `<p>Order: <b>${esc(q.words.join(' '))}</b></p>`);
      };
    } else if (q.type === 'say') {
      body.innerHTML = `<button class="micbig">${ICON.mic}<span>Tap and speak</span></button><p class="heard"></p><button class="linkbtn" id="skipmic">Can’t speak now — skip</button>`;
      const btn = $('.micbig', body), heard = $('.heard', body);
      btn.onclick = async () => {
        if (answered) return;
        btn.classList.add('listening'); heard.textContent = 'Listening…';
        try {
          const alts = await S.listen();
          btn.classList.remove('listening');
          if (!alts.length) { heard.textContent = 'I didn’t catch anything. Try again.'; return; }
          const hit = alts.find(a => H.check(a, q.accept).result !== 'wrong');
          heard.innerHTML = `I heard: <b>${esc(hit || alts[0])}</b>`;
          if (hit) reveal(true); else reveal(false, `<p>Listen to the model and try again next time.</p>`);
        } catch (err) {
          btn.classList.remove('listening');
          heard.textContent = err.message === 'not-allowed' ? 'Microphone permission was blocked.' : 'Speech recognition isn’t available here.';
        }
      };
      $('#skipmic', body).onclick = () => { if (!answered) { answered = true; done(true, Object.assign({}, q, { id: q.id })); } };
    }
  }

  // ===========================================================================
  // Typing component: romanization → Hangul preview, on-screen keyboard, mic
  function KoInput(o) {
    const el = document.createElement('div');
    el.className = 'koinput';
    el.innerHTML = `<form class="ki-row">
        <input class="ki-text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(o.placeholder || '')}">
        ${o.mic !== false && S.canListen && state.settings.mic ? `<button type="button" class="ki-btn ki-mic" aria-label="Speak">${ICON.mic}</button>` : ''}
        <button type="button" class="ki-btn ki-kbd" aria-label="Hangul keyboard">한</button>
        <button class="ki-btn ki-send" aria-label="Send">${ICON.send}</button>
      </form>
      <div class="ki-preview" aria-live="polite"></div>`;
    const inp = $('.ki-text', el), prev = $('.ki-preview', el);
    let expected = o.expected || [];
    const update = () => {
      const v = inp.value;
      if (H.hasLatin(v)) { prev.innerHTML = `<span class="arrow">→</span> <b>${esc(H.romanToHangul(v, expected))}</b> <span class="hint">tip: type “-” to split syllables, e.g. han-guk</span>`; prev.classList.add('on'); }
      else { prev.textContent = ''; prev.classList.remove('on'); }
    };
    inp.addEventListener('input', () => { Keyboard.sync(inp); update(); });
    $('form', el).onsubmit = e => {
      e.preventDefault();
      const v = inp.value.trim(); if (!v) return;
      Keyboard.hide();
      o.onSubmit(v, H.hasLatin(v) ? H.romanToHangul(v, expected) : v, { via: 'type' });
    };
    $('.ki-kbd', el).onclick = () => Keyboard.toggle(inp, () => update(), () => $('form', el).requestSubmit());
    const mic = $('.ki-mic', el);
    if (mic) mic.onclick = async () => {
      mic.classList.add('listening'); prev.classList.add('on'); prev.textContent = '🎤 Listening… speak now';
      try {
        const alts = await S.listen();
        mic.classList.remove('listening');
        if (!alts.length) { prev.textContent = 'I didn’t catch that — try again, or type.'; return; }
        prev.textContent = '';
        o.onSubmit(alts[0], alts[0], { via: 'mic', alts });
      } catch (err) {
        mic.classList.remove('listening');
        prev.textContent = err.message === 'not-allowed' ? 'Microphone permission was blocked — check your browser settings.' : 'Speech recognition isn’t available in this browser (try Chrome or Safari).';
      }
    };
    return {
      el, focus: () => { if (!matchMedia('(pointer:coarse)').matches) inp.focus(); },
      set: v => { inp.value = v; Keyboard.sync(inp); update(); },
      clear: () => { inp.value = ''; Keyboard.sync(inp); update(); },
      setExpected: e => { expected = e || []; update(); },
      input: inp,
    };
  }

  // On-screen 2-beolsik keyboard
  const Keyboard = (function () {
    const ROWS = [
      ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
      ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
      ['⇧', 'ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ', '⌫'],
    ];
    const SHIFT = { 'ㅂ': 'ㅃ', 'ㅈ': 'ㅉ', 'ㄷ': 'ㄸ', 'ㄱ': 'ㄲ', 'ㅅ': 'ㅆ', 'ㅐ': 'ㅒ', 'ㅔ': 'ㅖ' };
    let target = null, prefix = '', buf = [], shift = false, onChange = null, onEnter = null, internal = false;
    const el = () => $('#kbd');
    function draw() {
      el().innerHTML = ROWS.map(r => `<div class="krow">${r.map(k => {
        const label = shift && SHIFT[k] ? SHIFT[k] : k;
        const cls = k === '⇧' ? 'kk wide' + (shift ? ' on' : '') : k === '⌫' ? 'kk wide' : 'kk';
        return `<button type="button" class="${cls}" data-k="${k}">${label}</button>`;
      }).join('')}</div>`).join('') + `<div class="krow"><button type="button" class="kk wide" data-k="close">ABC ⌄</button>
        <button type="button" class="kk space" data-k=" ">space</button><button type="button" class="kk wide go" data-k="enter">↵</button></div>`;
    }
    function apply() {
      internal = true;
      target.value = prefix + H.composeJamo(buf);
      target.dispatchEvent(new Event('input'));
      internal = false;
      if (onChange) onChange();
    }
    function press(k) {
      if (!target) return;
      if (k === 'close') return hide();
      if (k === 'enter') { prefix = target.value; buf = []; if (onEnter) onEnter(); return; }
      if (k === '⇧') { shift = !shift; draw(); return; }
      if (k === '⌫') {
        if (buf.length) buf.pop(); else prefix = prefix.slice(0, -1);
        apply(); return;
      }
      if (k === ' ') { prefix = target.value + ' '; buf = []; apply(); return; }
      const j = shift && SHIFT[k] ? SHIFT[k] : k;
      buf.push(j);
      if (shift) { shift = false; draw(); }
      apply();
    }
    document.addEventListener('pointerdown', e => {
      const b = e.target.closest('#kbd .kk'); if (!b) return;
      e.preventDefault(); press(b.dataset.k);
    });
    function show(inp, change, enter) {
      target = inp; onChange = change; onEnter = enter; prefix = inp.value; buf = [];
      inp.setAttribute('inputmode', 'none'); inp.blur();
      draw(); el().classList.add('show'); document.body.classList.add('kbd-open');
      document.documentElement.style.setProperty('--kbd-h', el().offsetHeight + 'px');
      setTimeout(() => inp.scrollIntoView({ block: 'center', behavior: 'smooth' }), 50);
      const t = inp.closest('.koinput'); if (t) $('.ki-kbd', t).classList.add('on');
    }
    function hide() {
      if (target) { target.removeAttribute('inputmode'); const t = target.closest('.koinput'); if (t) $('.ki-kbd', t).classList.remove('on'); }
      target = null; el() && el().classList.remove('show'); document.body.classList.remove('kbd-open');
    }
    return {
      toggle(inp, change, enter) { if (target === inp) hide(); else show(inp, change, enter); },
      hide,
      sync(inp) { if (!internal && target === inp) { prefix = inp.value; buf = []; } },
    };
  })();

  // ===========================================================================
  // LIVE IT
  routes.live = function () {
    view().innerHTML = topbar('Live It', 'home') + `
      <section class="pagehead"><p class="eyebrow">말 · Live It</p><h1>Role-play</h1>
      <p class="lede">Jump into real situations and use what you’ve learned. Type in Hangul or romanization, tap a suggestion, or speak. Stuck? Tap the 💡 for help.</p></section>
      <a class="daily tutorcard" href="#/tutor"><span class="d-num">대화</span>
        <span class="d-text"><b>Practise with Claude</b><br>Free conversation, role-plays and drills built from what you’ve studied — in the Claude app, at no extra cost</span></a>
      <div class="scenes">${SCENES.map(sc => {
        const un = sceneUnlocked(sc), st = state.scenes[sc.id];
        const req = sc.requires.map(id => `Ch. ${chapterById(id).n}`).join(', ');
        return `<a class="scene ${un ? '' : 'locked'}" href="${un ? `#/scene/${sc.id}` : 'javascript:void 0'}">
          <span class="sc-emoji">${sc.emoji}</span>
          <span class="sc-body"><span class="sc-title">${esc(sc.title)} <span class="sc-ko">${esc(sc.ko)}</span></span>
          <span class="sc-set">${esc(sc.setting)}</span>
          <span class="sc-meta">${'●'.repeat(sc.level)}${'○'.repeat(3 - sc.level)} ${un ? (st ? `<b class="star">${'★'.repeat(st.stars)}${'☆'.repeat(3 - st.stars)}</b>` : 'New') : `${ICON.lock} Finish ${req}`}</span></span>
        </a>`;
      }).join('')}
      <p class="soon">More scenes coming as new chapters arrive: taxi, restaurant, asking for directions, shopping…</p></div>`;
  };

  function fill(str) {
    const name = state.settings.nameKo || '마리아';
    return String(str).replace(/\{name\}/g, name).replace(/\{이에요\}/g, H.copula(name)).replace(/\{country\}/g, state.settings.countryKo || '브라질');
  }
  function expandSay(list) {
    if (list === '@countries') {
      return COUNTRIES.flatMap(([c]) => [`저는 ${c} 사람이에요`, `${c} 사람이에요`, `저는 ${c} 사람입니다`, `저는 ${c}에서 왔어요`, `${c}에서 왔어요`]);
    }
    return list.map(fill);
  }

  function sceneSetup(sc, then) {
    const s = state.settings;
    view().innerHTML = topbar(sc.title, 'live') + `
      <section class="pagehead"><p class="eyebrow">Before we start</p><h1>Who are you?</h1>
      <p class="lede">Your name in Hangul, so the characters can use it. Type it in romanization and adjust — e.g. Pamela → 파멜라, John → 존, Maria → 마리아.</p></section>
      <div class="setup">
        <label>Your name in Korean</label><div id="nameIn"></div>
        <p class="namecheck"></p>
        <label for="ctry">Where are you from?</label>
        <select id="ctry">${COUNTRIES.map(([k, e]) => `<option value="${k}" ${s.countryKo === k ? 'selected' : ''}>${e} · ${k}</option>`).join('')}</select>
        <button class="btn primary" id="go">Start the scene →</button>
      </div>`;
    let nameVal = s.nameKo;
    const ki = KoInput({ mic: false, placeholder: 'e.g. pamella', onSubmit: () => $('#go').click() });
    $('#nameIn').appendChild(ki.el);
    if (s.nameKo) ki.set(s.nameKo);
    const nc = $('.namecheck');
    const upd = () => {
      const v = ki.input.value.trim();
      nameVal = H.hasLatin(v) ? H.romanToHangul(v) : v;
      nc.innerHTML = nameVal && H.isSyllable(nameVal.slice(-1)) ? `You’ll be <b class="kw" data-say="${esc(nameVal)}">${esc(nameVal)}</b> — “I’m ${esc(nameVal)}” = <b>저는 ${esc(nameVal)}${H.copula(nameVal)}</b>` : '';
    };
    ki.input.addEventListener('input', upd); upd();
    $('#go').onclick = () => {
      const clean = H.normHangul(nameVal);
      if (!clean || !H.isSyllable(clean.slice(-1))) { toast('Please type your name (it should end up in Hangul).'); return; }
      s.nameKo = clean; s.countryKo = $('#ctry').value; save();
      H.addToDictionary([clean]);
      then();
    };
  }

  routes.scene = function (id) {
    const sc = SCENES.find(x => x.id === id);
    if (!sc || !sceneUnlocked(sc)) return go('#/live');
    if (sc.needsName && !state.settings.nameKo) return sceneSetup(sc, () => playScene(sc));
    playScene(sc);
  };

  function playScene(sc) {
    let stepId = sc.start, hints = 0, mistakes = 0, hintLevel = 0, chipsUsed = 0, currentAccept = [];
    view().innerHTML = topbar(`${sc.emoji} ${esc(sc.title)}`, 'live') + `
      <details class="mission" open><summary>Mission card</summary><p>${esc(sc.setting)}</p>
        <ul>${sc.mission.map(m => `<li>${esc(m)}</li>`).join('')}</ul></details>
      <div class="chat" aria-live="polite"></div>
      <div class="composer">
        <p class="goal"></p>
        <div class="helpbox"></div>
        <div class="chips"></div>
        <div class="kiwrap"></div>
        <div class="tools"><button class="hintbtn">${ICON.bulb} Help</button><button class="linkbtn showchips">Suggestions</button></div>
      </div>`;
    const chat = $('.chat'), goal = $('.goal'), help = $('.helpbox'), chipsEl = $('.chips');
    const ki = KoInput({ placeholder: 'Type your answer (Hangul or romanization)…', onSubmit: (val, hangul, meta) => answer(val, hangul, meta) });
    $('.kiwrap').appendChild(ki.el);
    setTimeout(() => { const m = $('.mission'); if (m) m.open = false; }, 6000);

    const scroll = () => setTimeout(() => { const last = chat.lastElementChild; if (last) last.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, 30);
    function npcSay(line, opts) {
      if (!line) return;
      opts = opts || {};
      const ko = fill(line.ko), en = fill(line.en);
      const rate = line.fast ? 1.5 : line.slow ? 0.6 : 1;
      const b = document.createElement('div');
      b.className = 'bubble npc';
      b.innerHTML = `<span class="avatar">${sc.npc.emoji}</span><div class="bb">
        <span class="who">${esc(sc.npc.name)} · ${esc(sc.npc.en)}</span>
        <p class="bko" data-say="${esc(ko)}" data-rate="${rate}">${esc(ko)}</p>
        ${line.fast ? '' : rom(ko)}
        <div class="bactions">${speakBtn(ko, 'mini')}<button class="mini slow" data-say="${esc(ko)}" data-rate="0.6">🐢</button>
        <button class="mini entoggle">EN</button></div>
        <p class="ben">${esc(en)}</p></div>`;
      $('.speak', b).dataset.rate = rate;
      $('.entoggle', b).onclick = () => b.classList.toggle('show-en');
      chat.appendChild(b); scroll();
      if (!opts.silent) S.speak(ko, { rate });
    }
    function meSay(text, note) {
      const b = document.createElement('div'); b.className = 'bubble me';
      b.innerHTML = `<div class="bb"><p class="bko" data-say="${esc(text)}">${esc(text)}</p>${rom(text)}${note ? `<p class="bnote">${esc(note)}</p>` : ''}</div>`;
      chat.appendChild(b); scroll();
    }
    function sys(html, cls) {
      const b = document.createElement('div'); b.className = 'sysmsg ' + (cls || ''); b.innerHTML = html;
      chat.appendChild(b); scroll();
    }

    function enter(id, delay) {
      stepId = id; hintLevel = 0;
      const st = sc.steps[id];
      help.innerHTML = ''; chipsEl.innerHTML = ''; goal.textContent = '';
      setTimeout(() => {
        if (st.kind === 'end') return finish(st);
        npcSay(st.npc);
        if (st.kind === 'listen') return askListen(st);
        $('.composer').classList.remove('hidden');
        ki.el.style.display = '';
        $('.tools').style.display = '';
        goal.innerHTML = `🎯 ${esc(fill(st.goal))}`;
        currentAccept = st.responses.flatMap(r => expandSay(r.say));
        ki.setExpected(currentAccept);
        H.addToDictionary(currentAccept);
        ki.clear();
        if (sc.level === 1) showChips(st);
        ki.focus();
      }, delay || 0);
    }
    function showChips(st) {
      chipsEl.innerHTML = shuffle(st.chips.map(fill)).map(c => `<button class="chip">${esc(c)}</button>`).join('');
      $$('.chip', chipsEl).forEach(b => b.onclick = () => { chipsUsed++; answer(b.textContent, b.textContent, { via: 'chip' }); });
    }
    $('.showchips').onclick = () => showChips(sc.steps[stepId]);
    $('.hintbtn').onclick = () => {
      const st = sc.steps[stepId]; if (!st.hint) return;
      hintLevel = Math.min(hintLevel + 1, 3); hints++;
      const h = st.hint;
      let html = `<div class="wordbank">${h.words.map(([k, e]) => `<span class="wb" data-say="${esc(fill(k))}"><b>${esc(fill(k))}</b> ${esc(e)}</span>`).join('')}</div>`;
      if (hintLevel >= 2) html += `<p class="partial">Starts with: <b>${esc(fill(h.partial))}</b></p>`;
      if (hintLevel >= 3) html += `<p class="fullans">Say: <b class="kw" data-say="${esc(fill(h.answer))}">${esc(fill(h.answer))}</b> ${rom(fill(h.answer))}</p><p class="why">${esc(fill(h.why))}</p>`;
      help.innerHTML = html + (hintLevel < 3 ? `<p class="more">Tap Help again for more.</p>` : '');
      if (hintLevel >= 3) showChips(st);
    };

    function askListen(st) {
      goal.innerHTML = `👂 ${esc(st.question)}`;
      ki.el.style.display = 'none'; $('.tools').style.display = 'none';
      help.innerHTML = '';
      chipsEl.innerHTML = st.options.map((o, i) => `<button class="chip" data-i="${i}">${esc(o)}</button>`).join('');
      $$('.chip', chipsEl).forEach(b => b.onclick = () => {
        if (+b.dataset.i === st.answer) {
          sys(`✓ ${esc(st.options[st.answer])} — ${esc(st.explain)}`, 'ok');
          chipsEl.innerHTML = '';
          enter(st.next, 600);
        } else {
          mistakes++; b.disabled = true; b.classList.add('wrong');
          sys('Not that one — tap the bubble to listen again (🐢 for slow).', 'bad');
        }
      });
    }

    function matchPattern(r, input) {
      if (!r.pattern) return false;
      if (H.hasHangul(input) && !H.hasLatin(input)) return r.pattern.ko.test(H.normHangul(input));
      return r.pattern.rom.test(H.normRoman(input));
    }
    function answer(val, hangul, meta) {
      const st = sc.steps[stepId];
      if (!st || st.kind !== 'say') return;
      const inputs = meta && meta.alts ? meta.alts : [val];
      // 1) accepted responses
      for (const inp of inputs) for (const r of st.responses) {
        const res = H.check(inp, expandSay(r.say));
        if (res.result !== 'wrong') {
          const shown = res.match;
          let note = '';
          if (res.result === 'close') note = `Understood! Exact spelling: ${shown} (${H.romanize(shown)})`;
          if (meta && meta.via === 'mic') note = `🎤 heard “${inp}”`;
          return success(r, shown, [note, r.note].filter(Boolean).join(' · '));
        }
      }
      // 2) known mistakes
      for (const inp of inputs) for (const w of (st.wrong || [])) {
        if (H.check(inp, expandSay(w.say)).result === 'exact') {
          mistakes++;
          meSay(H.hasLatin(inp) ? H.romanToHangul(inp) : inp);
          sys(`🤔 ${esc(fill(w.tip))}`, 'bad'); ki.clear(); return;
        }
      }
      // 3) flexible patterns (e.g. any name)
      for (const inp of inputs) for (const r of st.responses) {
        if (matchPattern(r, inp)) return success(r, H.hasLatin(inp) ? H.romanToHangul(inp) : inp, 'Understood!');
      }
      // 4) not understood
      mistakes++;
      meSay(meta && meta.via === 'mic' ? inputs[0] : hangul || val, meta && meta.via === 'mic' ? '🎤 what I heard' : '');
      sys(`${esc(sc.npc.name)} looks a little confused… Try again, or tap <b>💡 Help</b>.`, 'bad');
      if (sc.level > 1 && !chipsEl.children.length) showChips(st);
      ki.clear();
    }
    function success(r, text, note) {
      meSay(text.replace(/\s+([?.!,])/g, '$1'), note);
      ki.clear(); help.innerHTML = ''; chipsEl.innerHTML = ''; goal.textContent = '';
      Keyboard.hide();
      if (r.react) setTimeout(() => npcSay(r.react), 500);
      enter(r.next, r.react ? 1900 : 700);
    }
    function finish(st) {
      if (st.npc) npcSay(st.npc);
      $('.composer').classList.add('hidden');
      const stars = (hints + mistakes <= 1 && chipsUsed <= 2) ? 3 : (hints + mistakes <= 5) ? 2 : 1;
      const prev = state.scenes[sc.id];
      state.scenes[sc.id] = { stars: Math.max(stars, prev ? prev.stars : 0), plays: (prev ? prev.plays : 0) + 1 };
      bumpStreak(); save();
      setTimeout(() => {
        sys(`<div class="endcard"><div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
          <p><b>Scene complete!</b> ${hints ? `${hints} hint${hints > 1 ? 's' : ''}` : 'No hints'} · ${mistakes} slip${mistakes === 1 ? '' : 's'} · ${chipsUsed} suggestion${chipsUsed === 1 ? '' : 's'} used</p>
          <p class="small">For 3 stars: type or speak your answers yourself, with little help.</p>
          <div class="row"><button class="btn primary" id="replay">Play again</button><a class="btn ghost" href="#/live">All scenes</a></div></div>`, 'end');
        $('#replay').onclick = () => playScene(sc);
      }, st.npc ? 1200 : 200);
    }
    enter(sc.start, 300);
  }

  // ===========================================================================
  // SETTINGS
  // ===========================================================================
  // EXAM — answer sheet for a real TOPIK I past paper, marked with the official key
  const EX = {
    L: { name: 'Listening', ko: '듣기', from: 0, n: 30, min: 40 },
    R: { name: 'Reading', ko: '읽기', from: 30, n: 40, min: 60 },
  };
  const BUB = ['', '①', '②', '③', '④'];
  let examTick = null;
  const examById = id => state.exams.find(e => e.id === id);
  const keyDone = (e, part) => e.key.slice(EX[part].from, EX[part].from + EX[part].n).every(x => x >= 1 && x <= 4);
  /** Parse "3 1 4 2…", "3142…" or "③①④②…" into a list of 1–4 */
  const parseKey = str => String(str).replace(/[①②③④]/g, c => BUB.indexOf(c)).replace(/[^1-4]/g, '').split('').map(Number);
  const parsePoints = str => (String(str).match(/\d+(\.\d+)?/g) || []).map(Number);
  const ptsOf = (e, i) => e.points ? e.points[i] : (i < 30 ? 100 / 30 : 2.5);

  function markExam(e, answers) {
    const res = { L: null, R: null, wrong: [], estimate: !e.points };
    for (const part of ['L', 'R']) {
      if (!keyDone(e, part)) continue;
      let pts = 0, right = 0;
      for (let i = EX[part].from; i < EX[part].from + EX[part].n; i++) {
        if (answers[i] === e.key[i]) { pts += ptsOf(e, i); right++; }
        else res.wrong.push({ q: i + 1, you: answers[i] || 0, key: e.key[i], pts: ptsOf(e, i) });
      }
      res[part] = { pts: Math.round(pts), right, n: EX[part].n };
    }
    res.complete = !!(res.L && res.R);
    res.total = (res.L ? res.L.pts : 0) + (res.R ? res.R.pts : 0);
    res.level = !res.complete ? null : res.total >= 140 ? 2 : res.total >= 80 ? 1 : 0;
    return res;
  }

  routes.exam = function () {
    const list = state.exams;
    view().innerHTML = topbar('Exam', 'home') + `
      <section class="pagehead"><p class="eyebrow">시험 · TOPIK I practice</p><h1>Do I pass A2?</h1>
      <p class="lede">Sit a real past TOPIK I paper with this app as your answer sheet. It times you like the real exam and marks you with the official answer key.</p></section>
      <div class="exam-how">
        <h3>How it works</h3>
        <ol>
          <li>Download a TOPIK I past paper from the official site, <a href="https://www.topik.go.kr" target="_blank" rel="noopener">topik.go.kr</a> (menu <b>학습자료 → 기출문제</b>). Each paper has a question booklet (PDF), the listening audio (MP3) and the answer key (정답).</li>
          <li>Add the paper here and type in the answer key — or skip that and add it after the exam so you can’t peek.</li>
          <li>Play the audio, read the booklet, and mark your answers ①–④ here. Listening: 30 questions, 40 min. Reading: 40 questions, 60 min.</li>
          <li>See your score out of 200: <b>80+ = level 1</b>, <b>140+ = level 2 (≈ A2)</b>.</li>
        </ol>
      </div>
      <ol class="exams">${list.map(e => {
        const last = e.attempts[e.attempts.length - 1];
        const r = last && markExam(e, last.answers);
        return `<li class="exam-row">
          <div><b>${esc(e.title)}</b>${e.builtin ? ' <span class="badge">key included</span>' : ''}<br><small>${e.attempts.length ? `${e.attempts.length} attempt${e.attempts.length > 1 ? 's' : ''}${r && r.complete ? ` · last: ${r.total}/200 · ${r.level ? 'Level ' + r.level : 'no level'}` : ''}` : 'Not taken yet'}${keyDone(e, 'L') && keyDone(e, 'R') ? '' : ' · <span class="warnc">answer key missing</span>'}</small></div>
          <div class="row">
            ${e.draft ? `<a class="btn primary" href="#/examtake/${e.id}">Resume</a>` : `<a class="btn primary" href="#/examtake/${e.id}">Take it</a>`}
            ${last ? `<a class="btn ghost" href="#/examresult/${e.id}/${e.attempts.length - 1}">Results</a>` : ''}
            ${e.builtin ? '' : `<a class="btn ghost" href="#/examedit/${e.id}">Key</a>`}
          </div>
          <div class="bk-slot" data-id="${e.id}" data-title="${esc(e.title)}"></div></li>`;
      }).join('') || '<li class="soon">No papers yet.</li>'}</ol>
      <a class="btn primary wide" href="#/examedit/new">+ Add a past paper</a>
      <p class="note">The app can’t download the papers for you: the official site doesn’t allow automatic downloads. Everything you enter — including attached booklets — stays on this device and is never uploaded.</p>`;
    fillBookletSlots();
  };

  // Booklet buttons: attach the question booklet (PDF) from this device, view it, or take it off
  async function fillBookletSlots() {
    const have = await Booklet.ids();
    $$('.bk-slot').forEach(slot => {
      const id = slot.dataset.id, on = have.includes(id);
      slot.innerHTML = on
        ? `<span class="bk-status">📖 Booklet attached</span><button class="linkbtn" data-bk="open">View</button><button class="linkbtn" data-bk="drop">Remove</button>`
        : `<button class="linkbtn" data-bk="attach">📎 Attach the question booklet (PDF)</button>`;
      slot.onclick = async ev => {
        const act = ev.target.dataset && ev.target.dataset.bk;
        if (act === 'attach' && await Booklet.pick(id)) { toast('Booklet saved on this device'); fillBookletSlots(); }
        if (act === 'open') Booklet.open(id, slot.dataset.title);
        if (act === 'drop' && confirm('Take the booklet off this device?')) { await Booklet.remove(id); Booklet.close(); fillBookletSlots(); }
      };
    });
  }
  async function bookletButton(e, el) {
    const have = (await Booklet.ids()).includes(e.id);
    el.innerHTML = have ? '<button class="btn ghost bk-toggle">📖 Booklet</button>' : '<button class="btn ghost bk-toggle">📎 Attach booklet</button>';
    el.querySelector('button').onclick = async () => {
      if (!have) { if (await Booklet.pick(e.id)) { toast('Booklet saved on this device'); bookletButton(e, el); Booklet.open(e.id, e.title); } return; }
      if (Booklet.isOpen()) Booklet.close(); else Booklet.open(e.id, e.title);
    };
  }

  // --- add / edit a paper and its key
  routes.examedit = function (id) {
    const isNew = id === 'new';
    const e = isNew ? { id: 'e' + Date.now(), title: '', key: Array(70).fill(0), points: null, attempts: [], draft: null } : examById(id);
    if (!e || e.builtin) return go('#/exam');
    const key = e.key.slice();
    const keyStr = part => key.slice(EX[part].from, EX[part].from + EX[part].n).map(x => x || '·').join('');
    view().innerHTML = topbar(isNew ? 'Add a paper' : 'Answer key', 'exam') + `
      <section class="pagehead"><p class="eyebrow">시험 · Paper</p><h1>${isNew ? 'Add a past paper' : esc(e.title)}</h1></section>
      <form class="examform" autocomplete="off">
        <label class="field"><span>Name of the paper</span><input id="title" class="txt" placeholder="e.g. TOPIK I · 91st exam" value="${esc(e.title)}" required></label>
        <p class="note">Answer key: from the 정답 file of the same exam. You can leave it empty and add it after you’ve taken the exam.</p>
        ${['L', 'R'].map(part => `
          <fieldset class="keyset"><legend>${EX[part].name} ${EX[part].ko} · questions ${EX[part].from + 1}–${EX[part].from + EX[part].n}</legend>
            <label class="field"><span>Type or paste the answers in order (e.g. <code>3142…</code> or <code>③①④②…</code>)</span>
            <input class="txt keytxt" data-part="${part}" inputmode="numeric" value="${keyStr(part).replace(/·/g, '').length ? keyStr(part) : ''}"></label>
            <p class="count" data-part="${part}"></p>
          </fieldset>`).join('')}
        <details ${e.points ? 'open' : ''}><summary>Points per question (optional, for an exact score)</summary>
          <p class="note">Questions are worth different points (배점), shown in the answer key. Enter them in order, separated by spaces. Without them the score is an estimate (each question weighted equally).</p>
          ${['L', 'R'].map(part => `<label class="field"><span>${EX[part].name} (${EX[part].n} numbers, total 100)</span>
            <input class="txt ptstxt" data-part="${part}" inputmode="numeric" value="${e.points ? e.points.slice(EX[part].from, EX[part].from + EX[part].n).join(' ') : ''}"></label>
            <p class="count pcount" data-part="${part}"></p>`).join('')}
        </details>
        <p class="formerr"></p>
        <div class="row"><button class="btn primary">Save</button>${isNew ? '' : '<button type="button" class="btn ghost danger" id="del">Delete paper</button>'}</div>
      </form>`;
    const upd = () => {
      $$('.keytxt').forEach(inp => {
        const part = inp.dataset.part, got = parseKey(inp.value), n = EX[part].n;
        $(`.count[data-part="${part}"]`).innerHTML = got.length === 0 ? 'Empty — you can add it later.' : got.length === n ? `✓ ${n} answers` : `<span class="warnc">${got.length} of ${n} answers</span>`;
      });
      $$('.ptstxt').forEach(inp => {
        const part = inp.dataset.part, got = parsePoints(inp.value), sum = got.reduce((a, b) => a + b, 0);
        $(`.pcount[data-part="${part}"]`).innerHTML = !got.length ? '' : got.length === EX[part].n && sum === 100 ? `✓ ${got.length} numbers, total 100` : `<span class="warnc">${got.length} numbers, total ${sum}</span>`;
      });
    };
    $$('.keytxt, .ptstxt').forEach(i => i.oninput = upd); upd();
    $('form').onsubmit = ev => {
      ev.preventDefault();
      const err = $('.formerr'); err.textContent = '';
      const title = $('#title').value.trim();
      if (!title) { err.textContent = 'Give the paper a name.'; return; }
      const newKey = Array(70).fill(0);
      for (const inp of $$('.keytxt')) {
        const part = inp.dataset.part, got = parseKey(inp.value);
        if (got.length && got.length !== EX[part].n) { err.textContent = `${EX[part].name}: ${got.length} answers — it needs exactly ${EX[part].n} (or leave it empty).`; return; }
        got.forEach((x, i) => newKey[EX[part].from + i] = x);
      }
      let points = null;
      const pl = parsePoints($('.ptstxt[data-part="L"]').value), pr = parsePoints($('.ptstxt[data-part="R"]').value);
      if (pl.length || pr.length) {
        for (const [part, got] of [['L', pl], ['R', pr]]) {
          const sum = got.reduce((a, b) => a + b, 0);
          if (got.length !== EX[part].n || sum !== 100) { err.textContent = `${EX[part].name} points: need ${EX[part].n} numbers adding up to 100 (you have ${got.length}, total ${sum}).`; return; }
        }
        points = [...pl, ...pr];
      }
      Object.assign(e, { title, key: newKey, points });
      if (isNew) state.exams.push(e);
      save(); toast('Saved');
      go('#/exam');
    };
    const del = $('#del');
    if (del) del.onclick = () => {
      if (!confirm(`Delete “${e.title}” and its results?`)) return;
      state.exams = state.exams.filter(x => x !== e); save(); go('#/exam');
    };
  };

  // --- taking the exam
  routes.examtake = function (id) {
    const e = examById(id);
    if (!e) return go('#/exam');
    if (!e.draft) {
      view().innerHTML = topbar(esc(e.title), 'exam') + `
        <section class="pagehead"><p class="eyebrow">시험 · Before you start</p><h1>${esc(e.title)}</h1></section>
        ${e.note ? `<p class="warn">${esc(e.note)}</p>` : ''}
        <div class="exam-how"><ol>
          <li>Have the question booklet (PDF) open — printed, or on another screen.</li>
          <li>Have the listening MP3 ready. Start it when you start the listening section; don’t pause it.</li>
          <li>Part 1 · Listening 듣기: questions 1–30, <b>40 minutes</b>.</li>
          <li>Part 2 · Reading 읽기: questions 31–70, <b>60 minutes</b>.</li>
          <li>Tap ①②③④ to answer. Your answers are saved as you go, so you can leave and come back.</li>
        </ol></div>
        <div class="bk-slot" data-id="${e.id}" data-title="${esc(e.title)}"></div>
        <label class="switch"><input type="checkbox" id="timed" checked> Use the timer (recommended)</label>
        <button class="btn primary wide" id="start">Start listening ▶</button>`;
      $('#start').onclick = () => {
        e.draft = { answers: Array(70).fill(0), part: 'L', started: Date.now(), timed: $('#timed').checked };
        save(); routes.examtake(id);
      };
      fillBookletSlots();
      return;
    }
    const d = e.draft, P = EX[d.part];
    view().innerHTML = topbar(`${P.name} ${P.ko}`, 'exam') + `
      <div class="examhead">
        <div><b>${esc(e.title)}</b><br><small>Part ${d.part === 'L' ? 1 : 2} of 2 · questions ${P.from + 1}–${P.from + P.n}</small></div>
        <div class="eh-right"><span class="bk-btnslot"></span>${d.timed ? '<div class="timer" aria-live="off"></div>' : ''}</div>
      </div>
      <p class="answered"></p>
      <ol class="sheet">${Array.from({ length: P.n }, (_, k) => {
        const i = P.from + k;
        return `<li class="sq"><span class="qn">${i + 1}</span>${[1, 2, 3, 4].map(c => `<button class="bub ${d.answers[i] === c ? 'on' : ''}" data-i="${i}" data-c="${c}" aria-label="Question ${i + 1}, answer ${c}">${BUB[c]}</button>`).join('')}</li>`;
      }).join('')}</ol>
      <button class="btn primary wide" id="next">${d.part === 'L' ? 'Finish listening → start reading' : 'Finish the exam and see my score'}</button>`;
    bookletButton(e, $('.bk-btnslot'));
    const count = () => {
      const n = d.answers.slice(P.from, P.from + P.n).filter(Boolean).length;
      $('.answered').textContent = `${n} of ${P.n} answered`;
    };
    count();
    $('.sheet').onclick = ev => {
      const b = ev.target.closest('.bub'); if (!b) return;
      const i = +b.dataset.i, c = +b.dataset.c;
      d.answers[i] = d.answers[i] === c ? 0 : c;
      $$(`.bub[data-i="${i}"]`).forEach(x => x.classList.toggle('on', +x.dataset.c === d.answers[i]));
      save(); count();
    };
    const advance = auto => {
      clearInterval(examTick);
      if (d.part === 'L') { d.part = 'R'; d.started = Date.now(); save(); if (auto) toast('Time’s up for listening — on to reading'); routes.examtake(id); window.scrollTo(0, 0); }
      else {
        e.attempts.push({ date: new Date().toISOString(), answers: d.answers.slice(), timed: d.timed });
        e.draft = null; bumpStreak(); save();
        if (auto) toast('Time’s up!');
        go(`#/examresult/${e.id}/${e.attempts.length - 1}`);
      }
    };
    $('#next').onclick = () => {
      const blank = d.answers.slice(P.from, P.from + P.n).filter(x => !x).length;
      if (blank && !confirm(`${blank} question${blank > 1 ? 's are' : ' is'} still blank. In the real exam a guess can’t hurt you. Finish anyway?`)) return;
      advance(false);
    };
    if (d.timed) {
      const tick = () => {
        const left = Math.max(0, d.started + P.min * 60000 - Date.now());
        const el = $('.timer'); if (!el) return clearInterval(examTick);
        el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}`;
        el.classList.toggle('low', left < 5 * 60000);
        if (left <= 0) advance(true);
      };
      tick(); examTick = setInterval(tick, 1000);
    }
  };

  // --- results
  routes.examresult = function (id, n) {
    const e = examById(id), a = e && e.attempts[+n];
    if (!a) return go('#/exam');
    const r = markExam(e, a.answers);
    const date = new Date(a.date).toLocaleDateString();
    const part = p => r[p] ? `<div class="pscore"><span>${EX[p].name} ${EX[p].ko}</span><b>${r[p].pts}<small>/100</small></b><small>${r[p].right}/${r[p].n} correct</small></div>`
      : `<div class="pscore"><span>${EX[p].name} ${EX[p].ko}</span><b>–</b><small>no answer key yet</small></div>`;
    const verdict = r.level === 2 ? ['pass2', '2급 · Level 2', 'You passed level 2 — that’s about A2. 축하해요!']
      : r.level === 1 ? ['pass1', '1급 · Level 1', `You reached level 1. You need ${140 - r.total} more points for level 2.`]
      : ['fail', 'No level yet', `Level 1 needs 80 points — you’re ${80 - r.total} away. Keep going with the Book!`];
    view().innerHTML = topbar('Results', 'exam') + `
      <section class="pagehead"><p class="eyebrow">${esc(e.title)} · ${date}</p><h1>Your result</h1></section>
      ${r.complete ? `<div class="verdict ${verdict[0]}"><div class="vt">${r.total}<small>/200</small></div><div><b>${verdict[1]}</b><br>${verdict[2]}</div></div>`
        : `<div class="verdict"><div><b>Add the answer key to see your score.</b><br>Your answers are saved.</div><a class="btn primary" href="#/examedit/${e.id}">Add the key</a></div>`}
      ${r.estimate && (r.L || r.R) ? '<p class="note">⚠︎ Estimated score: points per question weren’t entered, so every question counts the same. Add the points under “Key” for an exact score.</p>' : ''}
      <div class="pscores">${part('L')}${part('R')}</div>
      ${r.wrong.length ? `<h3>Questions to look at again</h3>
        <div class="tablewrap"><table class="wrongs"><thead><tr><th>No.</th><th>Section</th><th>Yours</th><th>Answer</th>${e.points ? '<th>Points</th>' : ''}</tr></thead><tbody>
        ${r.wrong.map(w => `<tr><td>${w.q}</td><td>${w.q <= 30 ? '듣기' : '읽기'}</td><td>${w.you ? BUB[w.you] : '—'}</td><td><b>${BUB[w.key]}</b></td>${e.points ? `<td>${w.pts}</td>` : ''}</tr>`).join('')}
        </tbody></table></div>` : ''}
      ${e.attempts.length > 1 ? `<h3>All attempts</h3><ul class="attempts">${e.attempts.map((x, k) => { const m = markExam(e, x.answers); return `<li><a href="#/examresult/${e.id}/${k}">${new Date(x.date).toLocaleDateString()} — ${m.complete ? `${m.total}/200` : 'not marked'}</a></li>`; }).join('')}</ul>` : ''}
      <div class="stack"><a class="btn primary" href="#/examtake/${e.id}">Take it again</a><a class="btn ghost" href="#/exam">All papers</a></div>`;
  };

  // ===========================================================================
  // TUTOR — practise with Claude in the Claude app (uses the user's own subscription).
  // The app writes a prompt from the user's progress; the chat ends with a review list
  // that the user pastes back here, and those items join the Daily review.
  const TUTOR_TOPICS = ['my day', 'food and cooking', 'weekend plans', 'family', 'hobbies', 'the weather', 'shopping', 'a trip to Korea', 'work or studies', 'surprise me'];
  const TUTOR_ROLES = [
    ['At a café in Seoul', 'You are the barista; I am a customer ordering.'],
    ['At a restaurant', 'You are the server; I order food, ask about spice and pay.'],
    ['Clothes shopping', 'You are the shop assistant; I look for clothes, ask about size and colour, and maybe exchange something.'],
    ['Asking for directions', 'You are a friendly passer-by in Seoul; I ask how to get somewhere by subway or on foot.'],
    ['At the doctor’s', 'You are the doctor; I explain how I feel and you give advice.'],
    ['Making plans with a friend', 'You are my Korean friend; we decide what to do this weekend, when and where to meet.'],
    ['Meeting someone new', 'You are a Korean student I just met at a language exchange; we introduce ourselves.'],
    ['A phone call', 'You are a friend calling me; we talk about what we did yesterday and plan to meet.'],
  ];

  function studiedChapters() {
    let chs = BOOK.filter(c => c.lessons.some(l => lessonDone(l.id)));
    if (!chs.length) chs = BOOK.slice(0, 5);
    return chs;
  }
  function tutorData() {
    const chs = studiedChapters();
    const words = [], seen = new Set();
    chs.forEach(c => c.items.forEach(it => { if (it.kind === 'word' && !seen.has(it.ko)) { seen.add(it.ko); words.push(it); } }));
    (state.chat || []).forEach(it => { if (!seen.has(it.ko) && !it.ko.includes(' ')) { seen.add(it.ko); words.push(it); } });
    // words about to be forgotten: due now, or answered wrong more than right
    const pool = poolFor(chs.concat(chatChapter() ? [chatChapter()] : []));
    const weak = pool.filter(it => ['word', 'phrase'].includes(it.kind) && state.srs[it.id] && (isDue(it.id) || state.srs[it.id].w > state.srs[it.id].r))
      .sort((a, b) => (state.srs[b.id].w - state.srs[b.id].r) - (state.srs[a.id].w - state.srs[a.id].r)).slice(0, 25);
    const grammar = [];
    chs.filter(c => c.n >= 5).forEach(c => c.lessons.forEach(l => { if (lessonDone(l.id) || !c.lessons.some(x => lessonDone(x.id))) grammar.push(`${l.title} (${l.ko})`); }));
    return { chs, words: words.slice(-300), weak, grammar };
  }

  function tutorPrompt(o) {
    const d = tutorData();
    const name = state.settings.nameKo;
    const lines = [];
    lines.push('You are my Korean tutor. Chat with me in Korean so I practise and remember what I have studied.', '');
    lines.push('ABOUT ME');
    lines.push(`- I am learning Korean with a textbook app, aiming for TOPIK I level 2 (about A2).${name ? ` Call me ${name}.` : ''}`);
    lines.push(`- Chapters I have studied: ${d.chs.map(c => `${c.n}. ${c.title}`).join('; ')}.`);
    if (d.grammar.length) lines.push(`- Grammar I know: ${d.grammar.join('; ')}.`);
    lines.push('- I usually type in romanization because I have no Korean keyboard (e.g. "jeoneun haksaeng-ieyo"). Read it as Korean and never count spelling in romanization as a mistake.');
    lines.push('');
    if (d.words.length) lines.push(`WORDS I KNOW (build the conversation from these): ${d.words.map(w => w.ko).join(', ')}`, '');
    if (d.weak.length) lines.push(`WORDS I AM ABOUT TO FORGET (bring each one into the conversation naturally, more than once): ${d.weak.map(w => `${w.ko} (${w.en})`).join(', ')}`, '');
    lines.push('HOW TO TALK WITH ME');
    lines.push('- Use standard polite Korean (해요체). Keep your messages short: 1–2 sentences, and ask one question at a time.');
    lines.push('- Only use the grammar and words above. Introduce at most one new word per message and give its meaning in brackets.');
    if (o.english === 'always') lines.push('- After each Korean message, add the English translation on a new line in italics.');
    else lines.push('- Do not translate your messages unless I type "?" — then translate your last message and give me a hint for my answer.');
    if (o.rom) lines.push('- After each Korean message, also add the romanization (Revised Romanization) on a new line.');
    lines.push('- If my message has a mistake, start your reply with ✏️ and the corrected sentence, plus a one-line explanation in English. Then continue the conversation. If my message is correct, do not comment on it — just reply naturally.');
    lines.push('- If something can be said in more than one correct way, say so instead of marking it wrong.');
    lines.push('- If I write in English or seem stuck, give me the first words of a possible answer so I can finish it.');
    lines.push('- Every few messages, reuse words or patterns I got wrong earlier.');
    lines.push('');
    lines.push('TODAY');
    if (o.mode === 'chat') lines.push(o.topic === 'surprise me' ? '- Free conversation. Choose an everyday topic that fits my level and start.' : `- Free conversation about ${o.topic}. Start by asking me a simple question about it.`);
    if (o.mode === 'role') { const r = TUTOR_ROLES[o.role] || TUTOR_ROLES[0]; lines.push(`- A role-play: ${r[0]}. ${r[1]} Stay in character, keep it realistic, and start the scene.`); }
    if (o.mode === 'grammar') lines.push(`- A mini-lesson on: ${o.point}. Explain it in 3 short lines in English with 2 examples. Then give me 8 short exercises one at a time (translate a sentence, or complete it), using words I know. Then chat with me for a few messages using this grammar.`);
    if (o.mode === 'vocab') lines.push('- A vocabulary workout. One at a time, give me an English word or short sentence from my "about to forget" list (or from the words I know) and ask me to say it in Korean. When I answer, ask me to use it in my own sentence. Mix in a few questions about my life using these words.');
    lines.push('');
    lines.push('WHEN I WRITE 끝 (or "review list")');
    lines.push('Stop the conversation and give me: (1) two or three things I did well, (2) my main mistakes with the correct form, and (3) a review list inside a code block, in exactly this format — the word REVIEW on the first line, then one item per line as "Korean = English", up to 15 items: words I did not know or got wrong, new words you taught me, and my wrong sentences in their corrected form.');
    lines.push('```', 'REVIEW', '가방 = bag', '어제 친구를 만났어요. = I met a friend yesterday.', '```');
    lines.push('');
    lines.push('Start now with your first message.');
    return lines.join('\n');
  }

  /** Items brought back from Claude chats form a virtual chapter in the Daily review */
  function chatChapter() {
    if (!state.chat || !state.chat.length) return null;
    return { id: 'chat', n: 0, title: 'From my chats', ko: '대화', lessons: [], items: state.chat.map(c => ({ id: c.id, kind: c.ko.includes(' ') ? 'phrase' : 'word', ko: c.ko, en: c.en })) };
  }
  /** Parse "한국어 = English" lines (bullets, numbers, romanization in brackets are tolerated) */
  function parseReview(text) {
    const out = [], seen = new Set();
    String(text).split(/\r?\n/).forEach(line => {
      line = line.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/, '').trim();
      const m = line.match(/^(.+?)\s*(?:=|→|—|–|:)\s*(.+)$/);
      if (!m) return;
      let ko = m[1].replace(/\s*[([][^)\]]*[A-Za-z][^)\]]*[)\]]\s*/g, ' ').replace(/[*_`]/g, '').trim();
      const en = m[2].replace(/[*_`]/g, '').trim();
      if (!H.hasHangul(ko) || /[A-Za-z]/.test(ko) || !/[A-Za-z]/.test(en)) return;
      ko = ko.replace(/\s+/g, ' ');
      if (seen.has(ko)) return; seen.add(ko);
      out.push({ ko, en });
    });
    return out;
  }
  const hashStr = s => { let h = 0; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36); };

  routes.tutor = function () {
    const t = state.tutor = Object.assign({ mode: 'chat', topic: 'my day', role: 0, point: '', english: 'ask', rom: false }, state.tutor || {});
    const d = tutorData();
    if (!d.grammar.includes(t.point)) t.point = d.grammar[d.grammar.length - 1] || '';
    const chip = (group, val, label, on) => `<button class="chip ${on ? 'on' : ''}" data-g="${group}" data-v="${esc(String(val))}">${esc(label)}</button>`;
    view().innerHTML = topbar('Practise with Claude', 'live') + `
      <section class="pagehead"><p class="eyebrow">대화 · Conversation practice</p><h1>Chat with a tutor</h1>
      <p class="lede">The app writes instructions for Claude based on what you’ve studied — your chapters, your words, and the words you’re about to forget. You chat in the Claude app (your subscription, no extra cost), then bring what you practised back here.</p></section>
      <div class="tutor-steps">
        <div class="tstep"><h3><span>1</span> Choose today’s practice</h3>
          <div class="chips">${chip('mode', 'chat', '💬 Free chat', t.mode === 'chat')}${chip('mode', 'role', '🎭 Role-play', t.mode === 'role')}${d.grammar.length ? chip('mode', 'grammar', '📐 Grammar', t.mode === 'grammar') : ''}${chip('mode', 'vocab', '🧠 Vocabulary', t.mode === 'vocab')}</div>
          ${t.mode === 'chat' ? `<p class="tlabel">Topic</p><div class="chips">${TUTOR_TOPICS.map(x => chip('topic', x, x, t.topic === x)).join('')}</div>` : ''}
          ${t.mode === 'role' ? `<p class="tlabel">Situation</p><div class="chips">${TUTOR_ROLES.map((r, i) => chip('role', i, r[0], +t.role === i)).join('')}</div>` : ''}
          ${t.mode === 'grammar' ? `<p class="tlabel">Grammar point</p><select class="txt" id="point">${d.grammar.map(g => `<option ${g === t.point ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}
          ${t.mode === 'vocab' ? `<p class="note">${d.weak.length ? `${d.weak.length} words you’re about to forget will be included: ${d.weak.slice(0, 8).map(w => esc(w.ko)).join(', ')}${d.weak.length > 8 ? '…' : ''}` : 'No weak words yet — Claude will quiz you on the words you know.'}</p>` : ''}
          <p class="tlabel">English help</p>
          <div class="chips">${chip('english', 'ask', 'Only when I type ?', t.english === 'ask')}${chip('english', 'always', 'Always translate', t.english === 'always')}</div>
          <label class="switch"><input type="checkbox" id="trom" ${t.rom ? 'checked' : ''}> Show romanization under Claude’s messages</label>
        </div>
        <div class="tstep"><h3><span>2</span> Copy the instructions and open Claude</h3>
          <div class="row tl"><button class="btn primary" id="tcopy">📋 Copy instructions</button><a class="btn ghost" href="https://claude.ai/new" target="_blank" rel="noopener">Open Claude ↗</a></div>
          <p class="note">In Claude, start a new chat, paste, and send. Type <b>?</b> when you’re stuck. To practise speaking, use the microphone or voice mode in the Claude app. When you’re done, type <b>끝</b> (or “review list”).</p>
          <details><summary>See the instructions</summary><textarea class="txt tprompt" id="tprompt" readonly rows="10"></textarea></details>
        </div>
        <div class="tstep"><h3><span>3</span> Bring back what you practised</h3>
          <p class="note">Copy Claude’s review list (the box starting with REVIEW) and paste it here. Those words and sentences join your Daily review, so they come back before you forget them.</p>
          <textarea class="txt" id="timport" rows="5" placeholder="REVIEW&#10;가방 = bag&#10;어제 친구를 만났어요. = I met a friend yesterday."></textarea>
          <p class="count" id="tcount"></p>
          <button class="btn primary" id="tadd" disabled>Add to my review</button>
        </div>
      </div>
      ${(state.chat || []).length ? `<h3>From my chats <small class="muted">(${state.chat.length})</small></h3>
        <ul class="phrases chatlist">${state.chat.slice().reverse().slice(0, 30).map(c => `<li data-say="${esc(c.ko)}"><span><span class="ko">${esc(c.ko)}</span> ${rom(c.ko)}<span class="en">${esc(c.en)}</span></span><button class="linkbtn" data-del="${c.id}" aria-label="Delete">✕</button></li>`).join('')}</ul>
        <a class="btn ghost wide" href="#/review/all">Practise them in the Daily review →</a>` : ''}`;
    const prompt = () => tutorPrompt(t);
    $('#tprompt').value = prompt();
    $$('.chip').forEach(b => b.onclick = () => { t[b.dataset.g] = b.dataset.g === 'role' ? +b.dataset.v : b.dataset.v; save(); routes.tutor(); });
    const pt = $('#point'); if (pt) pt.onchange = () => { t.point = pt.value; save(); $('#tprompt').value = prompt(); };
    $('#trom').onchange = e => { t.rom = e.target.checked; save(); $('#tprompt').value = prompt(); };
    $('#tcopy').onclick = async () => {
      const text = prompt();
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
        const ta = $('#tprompt'); ta.closest('details').open = true; ta.focus(); ta.select();
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      }
      toast(ok ? 'Copied! Now open Claude and paste.' : 'Select the text below and copy it.');
    };
    const imp = $('#timport'), cnt = $('#tcount'), add = $('#tadd');
    imp.oninput = () => {
      const got = parseReview(imp.value);
      cnt.textContent = imp.value.trim() ? (got.length ? `${got.length} item${got.length > 1 ? 's' : ''} found` : 'No “Korean = English” lines found yet.') : '';
      add.disabled = !got.length;
    };
    add.onclick = () => {
      const got = parseReview(imp.value);
      state.chat = state.chat || [];
      let n = 0;
      got.forEach(g => {
        const id = 'chat-' + hashStr(g.ko);
        const old = state.chat.find(c => c.id === id);
        if (old) { old.en = g.en; }
        else { state.chat.push({ id, ko: g.ko, en: g.en, added: Date.now() }); n++; }
        // due now, so it shows up in the next Daily review
        state.srs[id] = Object.assign(state.srs[id] || { b: 0, r: 0, w: 0 }, { due: 0, b: 0 });
      });
      H.addToDictionary(got.map(g => g.ko));
      save(); toast(`${n} new, ${got.length - n} updated — they’re in your Daily review`); routes.tutor();
    };
    $$('[data-del]').forEach(b => b.onclick = ev => {
      ev.stopPropagation();
      state.chat = state.chat.filter(c => c.id !== b.dataset.del); delete state.srs[b.dataset.del]; save(); routes.tutor();
    });
  };

  routes.settings = function () {
    const s = state.settings;
    view().innerHTML = topbar('Settings', 'home', { right: '<span></span>' }) + `
      <section class="pagehead"><h1>Settings</h1></section>
      <div class="settings">
        <div class="set"><label>Your name in Korean</label><div id="nameIn"></div><p class="small">Used in role-plays. Type romanization and it converts — or tap 한 for the Hangul keyboard.</p></div>
        <div class="set"><label for="ctry">Country</label><select id="ctry"><option value="">—</option>${COUNTRIES.map(([k, e]) => `<option value="${k}" ${s.countryKo === k ? 'selected' : ''}>${e} · ${k}</option>`).join('')}</select></div>
        <div class="set"><label>Romanization</label><div class="seg" id="romaji">
          ${[['show', 'Show'], ['tap', 'Tap to reveal'], ['hide', 'Hide']].map(([v, l]) => `<button data-v="${v}" class="${s.romaji === v ? 'on' : ''}">${l}</button>`).join('')}</div>
          <p class="small">Romanization follows the official Revised Romanization of Korean, based on how words are pronounced.</p></div>
        <div class="set"><label for="rate">Speech speed <span id="rateV">${s.rate.toFixed(1)}×</span></label>
          <input type="range" id="rate" min="0.5" max="1.2" step="0.1" value="${s.rate}">
          <button class="btn ghost small" data-say="안녕하세요. 만나서 반가워요.">Test voice</button>
          <p class="small">${S.hasKoreanVoice ? `Voice: ${esc(S.voiceName)}` : `<b>No Korean voice found.</b> iPhone/iPad: Settings → Accessibility → Spoken Content → Voices → Korean. Android: install “Speech Services by Google” and add Korean. Windows: Settings → Time & language → Speech → add Korean. Then reload.`}</p></div>
        <div class="set"><label><input type="checkbox" id="mic" ${s.mic ? 'checked' : ''}> Microphone practice</label>
          <p class="small">${S.canListen ? 'Speech recognition is available in this browser.' : 'Speech recognition isn’t available in this browser — Chrome (desktop/Android) or Safari works best.'}</p></div>
        <div class="set"><label><input type="checkbox" id="unlock" ${s.unlockAll ? 'checked' : ''}> Unlock everything</label><p class="small">Skip ahead if you already know some Korean.</p></div>
        <div class="set"><button class="btn danger" id="reset">Reset all progress</button></div>
        <div class="set about"><h3>About the content</h3>
          <p class="small">Pronunciation rules follow the <i>Standard Pronunciation</i> rules (표준 발음법) and romanization follows the <i>Revised Romanization of Korean</i> (국어의 로마자 표기법), both published by the National Institute of Korean Language (국립국어원). Chapter order follows standard beginner courses (e.g. King Sejong Institute). Audio uses your device’s Korean voice.</p></div>
      </div>`;
    const ki = KoInput({ mic: false, placeholder: 'e.g. pamella', onSubmit: () => {} });
    $('#nameIn').appendChild(ki.el); if (s.nameKo) ki.set(s.nameKo);
    ki.input.addEventListener('change', () => {
      const v = ki.input.value.trim(); const k = H.normHangul(H.hasLatin(v) ? H.romanToHangul(v) : v);
      s.nameKo = k; save(); if (k) { ki.set(k); toast(`Saved: ${k}`); }
    });
    ki.input.addEventListener('blur', () => ki.input.dispatchEvent(new Event('change')));
    $('#ctry').onchange = e => { s.countryKo = e.target.value; save(); };
    $$('#romaji button').forEach(b => b.onclick = () => { s.romaji = b.dataset.v; save(); routes.settings(); });
    $('#rate').oninput = e => { s.rate = +e.target.value; S.rate = s.rate; $('#rateV').textContent = s.rate.toFixed(1) + '×'; save(); };
    $('#mic').onchange = e => { s.mic = e.target.checked; save(); };
    $('#unlock').onchange = e => { s.unlockAll = e.target.checked; save(); };
    $('#reset').onclick = () => {
      if (!confirm('Reset all lessons, reviews and scenes? Your settings are kept.')) return;
      Object.assign(state, { lessons: {}, srs: {}, best: {}, scenes: {}, streak: { last: null, count: 0 } }); save(); toast('Progress reset'); go('#/home');
    };
  };

  // ===========================================================================
  // Boot
  const dictWords = [];
  BOOK.forEach(ch => ch.items.forEach(it => {
    if (it.kind === 'fill') dictWords.push(it.answer, ...fullSentence(it).replace(/[?.!,]/g, '').split(' '));
    else if (it.kind !== 'letter') dictWords.push(it.ko);
  }));
  BOOK.forEach(ch => ch.lessons.forEach(l => l.pages.forEach(p => p.blocks.forEach(b => { if (b.t === 'phrases') b.items.forEach(x => dictWords.push(x.ko)); }))));
  SCENES.forEach(sc => Object.values(sc.steps).forEach(st => (st.responses || []).forEach(r => { if (Array.isArray(r.say)) dictWords.push(...r.say.filter(x => !x.includes('{'))); })));
  COUNTRIES.forEach(([c]) => dictWords.push(c));
  dictWords.push('저는', '사람이에요', '주세요', '있어요', '이에요', '예요', '씨');
  (state.chat || []).forEach(c => dictWords.push(c.ko));
  H.addToDictionary(dictWords);
  if (state.settings.nameKo) H.addToDictionary([state.settings.nameKo]);
  render();
  // expose for debugging / tests
  window.__app = { state, buildSession, makeQuestion, poolFor };
})();
