/* Sonanno tracks.js: songs anyone may use with credit. All by Kevin MacLeod (incompetech.com), Creative Commons: By Attribution 4.0.
   The files are in assets/music: their first 70 seconds, made smaller by tools/music.sh. Whoever picks one gets its credit on the last card, the link and the page. */
(function (root) {
  'use strict';
  const S = (root.Sonanno = root.Sonanno || {});
  const me = root.document && document.currentScript && document.currentScript.src;
  const base = me ? new URL('../../', me).href : ''; // the site, also when a shared page on another address loads this file
  const T = (id, title, feel, mood) => ({ id, title, feel, mood, file: base + 'assets/music/' + id + '.mp3' });
  const TRACKS = [
    T('carefree', 'Carefree', 'Light and sunny, a whistle-along', 'hopeful'),
    T('wholesome', 'Wholesome', 'Warm ukulele, easy smile', 'hopeful'),
    T('inspired', 'Inspired', 'Gentle build to something bigger', 'hopeful'),
    T('pamgaea', 'Pamgaea', 'Drums and drive, eyes forward', 'driven'),
    T('hyperfun', 'Hyperfun', 'Fast, bright and busy', 'driven'),
    T('relaxing-piano-music', 'Relaxing Piano Music', 'Soft piano, room to breathe', 'tender'),
    T('heartwarming', 'Heartwarming', 'Strings that hold you close', 'tender'),
    T('dreams-become-real', 'Dreams Become Real', 'Slow, hopeful swell', 'tender'),
    T('monkeys-spinning-monkeys', 'Monkeys Spinning Monkeys', 'Playful and a little silly', 'restless'),
    T('sneaky-snitch', 'Sneaky Snitch', 'Tiptoeing, up to something', 'restless'),
    T('investigations', 'Investigations', 'Curious, a puzzle being solved', 'restless'),
    T('cheery-monday', 'Cheery Monday', 'Bouncy and bright', 'celebrate'),
    T('life-of-riley', 'Life of Riley', 'A happy stroll with a grin', 'celebrate'),
    T('thinking-music', 'Thinking Music', 'Calm, a quiet look back', 'calm'),
    T('soaring', 'Soaring', 'Wide and airy', 'calm')
  ];
  const find = (id) => TRACKS.find((t) => t.id === id) || null;
  /* the words Kevin MacLeod asks for, with the title in */
  const credit = (t) => `“${t.title}” Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/ Shortened from the original.`;
  const short = (t) => `Music: “${t.title}” by Kevin MacLeod (incompetech.com), CC BY 4.0, shortened`;
  S.tracks = { TRACKS, find, credit, short };
})(typeof globalThis !== 'undefined' ? globalThis : this);
