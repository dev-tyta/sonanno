/* Sonanno sound.js
   A small generative soundtrack made with the Web Audio API. No audio files, no network.
   createSoundtrack({mood, seed}) -> { start, stop, toggle, setIntensity, setMood, isPlaying, stream, analyser }
   The mood sets the key, the tempo and the sounds. Your writing sets the seed, so the same
   writing always gets the same tune. Intensity (0 to 1) follows the card: it lifts on your
   busiest month and fades for the letter. */
(function (root) {
  'use strict';
  var S = (root.Sonanno = root.Sonanno || {});

  var MOODS = {
    hopeful: { bpm: 96, root: 60, roots: [0, -3, -7, -5], qual: ['M', 'm', 'M', 'M'], wave: 'triangle', scale: [0, 2, 4, 7, 9], kick: 0, hat: 0.35, arp: 0.7, barsPer: 1 },
    driven: { bpm: 120, root: 57, roots: [0, -4, 3, -2], qual: ['m', 'M', 'M', 'M'], wave: 'sawtooth', scale: [0, 3, 5, 7, 10], kick: 1, hat: 0.7, arp: 0.6, barsPer: 1 },
    tender: { bpm: 68, root: 62, roots: [0, -3, 5, 7], qual: ['M', 'm', 'M', 'M'], wave: 'sine', scale: [0, 2, 4, 7, 9], kick: 0, hat: 0, arp: 0.35, barsPer: 2 },
    restless: { bpm: 104, root: 64, roots: [0, -2, 5, -5], qual: ['m', 'M', 'm', 'M'], wave: 'triangle', scale: [0, 2, 3, 5, 7, 9, 10], kick: 0.5, hat: 0.5, arp: 0.8, barsPer: 1 }
  };
  var CHORD = { M: [0, 4, 7], m: [0, 3, 7] };

  function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function createSoundtrack(opts) {
    opts = opts || {};
    var mood = MOODS[opts.mood] ? opts.mood : 'hopeful';
    var cfg = MOODS[mood], rand = rng(opts.seed || 1);
    var ctx = null, master, wet, dry, comp, streamDest, analyser, noiseBuf;
    var timer = null, nextTime = 0, step = 0, playing = false, energy = 0.5, target = 0.5, gainLevel = 1, pattern = [];

    function buildPattern() {
      var r = rng((opts.seed || 1) + mood.length * 977);
      pattern = [];
      for (var b = 0; b < 4; b++) {
        var bar = [];
        for (var i = 0; i < 16; i++) bar.push({ on: r() < (i % 4 === 0 ? 0.85 : i % 2 === 0 ? 0.5 : 0.22), deg: Math.floor(r() * 7) });
        pattern.push(bar);
      }
    }
    function ensure() {
      if (ctx) return;
      var AC = root.AudioContext || root.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0;
      comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
      dry = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = 0.28; dry.gain.value = 1;
      var conv = ctx.createConvolver();
      var len = Math.floor(ctx.sampleRate * 1.8), imp = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var c = 0; c < 2; c++) { var d = imp.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      conv.buffer = imp;
      dry.connect(master); wet.connect(conv); conv.connect(master);
      master.connect(comp);
      analyser = ctx.createAnalyser(); analyser.fftSize = 512;
      comp.connect(ctx.destination); comp.connect(analyser);
      streamDest = ctx.createMediaStreamDestination(); comp.connect(streamDest);
      var nb = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate), nd = nb.getChannelData(0);
      for (var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
      noiseBuf = nb;
      buildPattern();
    }
    function out(node, send) { node.connect(dry); if (send) { var g = ctx.createGain(); g.gain.value = send; node.connect(g); g.connect(wet); } }

    function pad(freqs, t, dur) {
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + energy * 1700; lp.Q.value = 0.4;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085 + 0.05 * energy, t + Math.min(0.5, dur * 0.3)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      lp.connect(g); out(g, 0.6);
      freqs.forEach(function (f) {
        [-6, 6].forEach(function (det) { var o = ctx.createOscillator(); o.type = cfg.wave === 'sawtooth' ? 'sawtooth' : cfg.wave; o.frequency.value = f; o.detune.value = det; var og = ctx.createGain(); og.gain.value = cfg.wave === 'sawtooth' ? 0.45 : 0.9; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.1); });
      });
    }
    function pluck(f, t, vol) {
      var o = ctx.createOscillator(); o.type = cfg.wave === 'sine' ? 'sine' : 'triangle'; o.frequency.value = f;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + (cfg.bpm < 80 ? 0.9 : 0.42));
      o.connect(g); out(g, 0.5); o.start(t); o.stop(t + 1);
    }
    function bass(f, t, dur) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      var o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f; var g2 = ctx.createGain(); g2.gain.value = 0.12;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.02); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.connect(g); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(dry); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    }
    function kick(t) {
      var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      var g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(dry); o.start(t); o.stop(t + 0.25);
    }
    function hat(t, v) {
      var s = ctx.createBufferSource(); s.buffer = noiseBuf; var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7200;
      var g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(hp); hp.connect(g); g.connect(dry); s.start(t); s.stop(t + 0.08);
    }

    function barNotes(barIdx) {
      var ci = Math.floor(barIdx / cfg.barsPer) % 4;
      var base = cfg.root + cfg.roots[ci], q = CHORD[cfg.qual[ci]];
      return { root: base, tones: q.map(function (n) { return base + n; }) };
    }
    function stepDur() { return 60 / (cfg.bpm * (1 + 0.1 * energy)) / 4; }
    function schedule(st, t) {
      var barIdx = Math.floor(st / 16), pos = st % 16, bn = barNotes(barIdx), sd = stepDur();
      energy += (target - energy) * 0.12;
      if (pos === 0 && (barIdx % cfg.barsPer) === 0) {
        var voices = bn.tones.map(function (n) { return mtof(n); }).concat([mtof(bn.tones[0] + 12)]);
        pad(voices, t, sd * 16 * cfg.barsPer + 0.3);
      }
      if (pos % 8 === 0) bass(mtof(bn.root - 12), t, sd * (cfg.bpm < 80 ? 12 : 7));
      var cell = pattern[barIdx % 4][pos];
      if (cell.on && rand() < cfg.arp * (0.25 + 0.75 * energy)) {
        var pool = bn.tones.concat(cfg.scale.map(function (s) { return cfg.root + s; }));
        var note = pool[cell.deg % pool.length] + (cell.deg % 2 ? 12 : 24);
        pluck(mtof(note), t, 0.06 + 0.05 * energy);
      }
      if (cfg.kick && energy > 0.45 && (pos % 4 === 0 || (cfg.kick < 1 && pos === 10))) kick(t);
      if (cfg.hat && energy > 0.3 && pos % 2 === 1) hat(t, 0.025 * cfg.hat * (0.4 + energy));
      master.gain.setTargetAtTime(gainLevel * (0.5 + 0.35 * energy), t, 0.2);
    }
    function tick() {
      while (nextTime < ctx.currentTime + 0.18) { schedule(step, nextTime); nextTime += stepDur(); step++; }
    }

    var api = {
      get mood() { return mood; },
      isPlaying: function () { return playing; },
      start: function () {
        ensure();
        var p = ctx.resume ? ctx.resume() : Promise.resolve();
        return Promise.resolve(p).then(function () {
          if (playing) return;
          playing = true; nextTime = ctx.currentTime + 0.08; step = 0; gainLevel = 1;
          master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0.5 + 0.35 * energy, ctx.currentTime, 0.3);
          timer = setInterval(tick, 30); tick();
        });
      },
      stop: function () {
        if (!ctx || !playing) return;
        playing = false; clearInterval(timer);
        master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      },
      toggle: function () { return playing ? (api.stop(), Promise.resolve(false)) : api.start().then(function () { return true; }); },
      setIntensity: function (x) { target = Math.max(0, Math.min(1, x)); },
      setMood: function (m) { if (MOODS[m]) { mood = m; cfg = MOODS[m]; if (ctx) buildPattern(); } },
      get stream() { ensure(); return streamDest.stream; },
      get analyser() { ensure(); return analyser; },
      get context() { ensure(); return ctx; },
      bpm: function () { return cfg.bpm; }
    };
    return api;
  }

  /* the music for a review: the person's own song (this device only), a track from the library, or the tune made from their months.
     Same shape as a soundtrack: start, stop, setIntensity, stream. A song starts where they chose; a library track rises and falls with the months.
     Both fade out over the last two seconds of the show. src overrides where the track is fetched from (the downloaded page carries it inside). */
  function music(r, seconds, src) {
    var made = createSoundtrack({ mood: S.review.mood(r.months), seed: S.review.seed(r) });
    var own = !!(r.sound && r.sound.own && S.keep), track = !own && r.track && S.tracks && S.tracks.find(r.track);
    if (!own && !track) return made;
    var ctx = null, el = null, level = null, fade = null, dest = null, ready = null, began = 0, from = own ? (r.sound.at || 0) : 0;
    function load() {
      return (ready = ready || (own ? S.keep.get('song').then(function (b) { return b && URL.createObjectURL(b); }) : Promise.resolve(src || track.file)).then(function (url) {
        if (!url) return null;
        ctx = new (root.AudioContext || root.webkitAudioContext)();
        el = new Audio(); if (!own) el.crossOrigin = 'anonymous'; el.preload = 'auto'; el.src = url;
        level = ctx.createGain(); fade = ctx.createGain(); dest = ctx.createMediaStreamDestination();
        ctx.createMediaElementSource(el).connect(level); level.connect(fade); fade.connect(ctx.destination); fade.connect(dest);
        return el;
      }).catch(function () { return null; }));
    }
    return {
      start: function () {
        return load().then(function (a) {
          if (!a) return made.start();
          if (!began) { a.currentTime = from; began = 1; }
          var now = ctx.currentTime, left = seconds ? Math.max(0.1, seconds - (a.currentTime - from)) : 0;
          fade.gain.cancelScheduledValues(now); fade.gain.setValueAtTime(0, now); fade.gain.linearRampToValueAtTime(1, now + 0.6);
          if (left) { fade.gain.setValueAtTime(1, now + Math.max(0.7, left - 2)); fade.gain.linearRampToValueAtTime(0, now + left); }
          return ctx.resume().then(function () { return a.play(); });
        });
      },
      stop: function () { if (el) el.pause(); else made.stop(); },
      restart: function () { began = 0; },
      /* x is 0 to 1: how good the month on the card was. A song of their own keeps its loudness */
      setIntensity: function (x) { if (level && !own) level.gain.setTargetAtTime(0.45 + 0.55 * Math.max(0, Math.min(1, x)), ctx.currentTime, 0.5); },
      load: load,
      get stream() { return dest ? dest.stream : made.stream; }
    };
  }

  S.music = music;
  S.MOOD_BPM = { hopeful: 96, driven: 120, tender: 68, restless: 104 };
  S.createSoundtrack = createSoundtrack;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof globalThis !== 'undefined' ? globalThis : this);
