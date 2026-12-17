/* Sonanno paste.js: a finished review, pasted, cut into numbered sentences for sorting, then placed as lines.
   The AI only answers with a place for each number; the words on the cards are always the person's own. */
(function (root) {
  'use strict';
  const S = (root.Sonanno = root.Sonanno || {}), MAX_CHARS = 20000, MAX_SENTENCES = 150, LINE = 160;

  /* a sentence too long for a card is cut where it breathes: a semicolon, a comma, else a space */
  function fit(t) {
    if (t.length <= LINE) return [t];
    const cut = Math.max(t.lastIndexOf('; ', LINE), t.lastIndexOf(', ', LINE), t.lastIndexOf(' — ', LINE));
    const at = cut > 60 ? cut + 1 : t.lastIndexOf(' ', LINE - 1) > 60 ? t.lastIndexOf(' ', LINE - 1) : LINE - 1;
    return [t.slice(0, at).trim()].concat(fit(t.slice(at).trim()));
  }

  /* {sentences} or {error} when the writing is too long or says nothing */
  function split(text) {
    text = String(text || '').normalize('NFC');
    if (text.length > MAX_CHARS) return { error: `That is ${text.length.toLocaleString('en')} letters. Paste up to 20,000: a shorter part, or the parts that matter most.` };
    const out = [];
    text.split(/\n+/).forEach((para) => {
      const p = para.replace(/^\s*(?:[-*•–]|\d+[.)])\s+/, '').replace(/\s+/g, ' ').trim();
      if (!p) return;
      p.split(/(?<=[.!?…]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\p{N}])/u).forEach((s) => { s = s.trim(); if (/[\p{L}\p{N}]/u.test(s)) out.push(...fit(s)); });
    });
    if (!out.length) return { error: 'There is nothing to sort yet.' };
    if (out.length > MAX_SENTENCES) return { error: `That is ${out.length} sentences. Paste up to 150.` };
    return { sentences: out };
  }

  const KIND = { done: 'done', best: 'best', hard: 'hard', loss: 'hard', who: 'who', learned: 'learned', next: 'next' };
  /* the sorted sentences as lines, and the ones left out (anything the AI could not place, or that would not fit) */
  function place(sentences, places) {
    const lines = [], left = [];
    sentences.forEach((text, i) => {
      const kind = KIND[places && places[i]];
      if (kind && lines.length < 40) lines.push(places[i] === 'loss' ? { kind, title: '', text, pasted: true, loss: true } : { kind, title: '', text, pasted: true });
      else left.push(text);
    });
    return { lines, left };
  }

  /* writing saved by the old reader (sonanno:v1), offered once so nothing is lost */
  function oldDraft() { try { const o = JSON.parse(localStorage.getItem('sonanno:v1')); return o && typeof o.text === 'string' && o.text.trim() ? o.text : ''; } catch (e) { return ''; } }

  S.paste = { split, place, oldDraft, MAX_CHARS, MAX_SENTENCES };
})(typeof globalThis !== 'undefined' ? globalThis : this);
