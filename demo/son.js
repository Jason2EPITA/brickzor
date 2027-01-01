// Les sons du jeu iPhone (SoundBank.swift), recalculés au lancement, et les musiques.
const Son = (() => {
  let ctx, busE, busM, source = null, piste = null, demande = null;
  const sons = {}, pistes = {};
  const lire = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const etat = { musique: lire("bz_musique") !== "0", effets: lire("bz_effets") !== "0" };
  // [début de la boucle, fin], en secondes
  const BOUCLES = { menu: [712783, 4100032], niveau1: [2287213, 5611456], niveau2: [1179403, 3524544], niveau3: [2040593, 6766528] };
  const note = m => 440 * 2 ** ((m - 69) / 12);

  function ton(f0, f1, dur, onde, vol, tenu) {
    const R = ctx.sampleRate, n = Math.floor(dur * R), out = new Float32Array(n);
    let ph = 0, bas = 0;
    const blep = (t, dt) => { if (t < dt) { const x = t / dt; return x + x - x * x - 1; } if (t > 1 - dt) { const x = (t - 1) / dt; return x * x + x + x + 1; } return 0; };
    const creneau = (p, dt, l) => { let s = p - l; if (s < 0) s += 1; return (p < l ? 1 : -1) + blep(p, dt) - blep(s, dt); };
    for (let i = 0; i < n; i++) {
      const p = i / n, dt = f0 * (f1 / f0) ** p / R, t = i / R;
      ph += dt; if (ph >= 1) ph -= 1;
      let s;
      if (onde === "carre") s = .8 * creneau(ph, dt, .5);
      else if (onde === "pulse") s = .8 * creneau(ph, dt, .25);
      else if (onde === "tri") s = 1 - 4 * Math.abs(ph - .5);
      else if (onde === "sin") s = Math.sin(2 * Math.PI * ph);
      else { bas += (1 - Math.exp(-2 * Math.PI * dt)) * (Math.random() * 2 - 1 - bas); s = bas * 2.2; }
      out[i] = s * vol * Math.min(1, t / .003) * Math.min(1, (dur - t) / Math.min(.012, dur * .3)) * (tenu ? 1 : Math.exp(-3.6 * p));
    }
    return out;
  }
  // parties : [départ, f0, f1, durée, onde, volume, tenu]
  function melange(parties) {
    const R = ctx.sampleRate, l = parties.map(([a, ...r]) => [Math.floor(a * R), ton(...r)]);
    const b = ctx.createBuffer(1, Math.max(...l.map(([a, s]) => a + s.length)), R), d = b.getChannelData(0);
    for (const [a, s] of l) for (let i = 0; i < s.length; i++) d[a + i] += s[i];
    return b;
  }
  const air = (notes, onde, vol) => { let t = 0; return notes.map(([m, d]) => { const r = [t, note(m), note(m), d * 1.5, onde, vol]; t += d; return r; }); };
  const bulle = (h = 1, v = 1) => [[0, 4000, 4000, .012, "bruit", .16 * v], ...[[0, 1], [.085, .28], [.17, .1]].flatMap(([a, k]) =>
    [[a, 420 * h, 980 * h, .055, "sin", .46 * v * k], [a, 980 * h, 620 * h, .05, "tri", .12 * v * k]])];
  const n = note;
  const BANQUE = {
    brique: [1, .94, 1.06, .97, 1.03, .91, 1.08].map(h => bulle(h)),
    blinde: [[[0, 310, 250, .1, "carre", .18], [0, 870, 870, .05, "tri", .18], [0, 1500, 700, .05, "bruit", .4]]],
    casse: [[...bulle(.72, 1.15), [0, 1700, 350, .22, "bruit", .4], [0, 240, 90, .18, "tri", .36], [.05, 2600, 900, .1, "bruit", .18]]],
    rebond: [[[0, 330, 330, .045, "tri", .24]]],
    raquette: [[[0, 240, 330, .06, "tri", .34], [0, 660, 660, .03, "tri", .12]]],
    lance: [[[0, 220, 880, .16, "pulse", .26], [0, 2000, 2000, .1, "bruit", .08]]],
    palier: [[[0, n(81), n(81), .3, "pulse", .12], [.04, n(84), n(84), .28, "pulse", .12], [.08, n(88), n(88), .28, "pulse", .13], [.12, n(93), n(93), .3, "tri", .2]]],
    feu: [[[0, 900, 2600, .34, "bruit", .34], [0, 160, 420, .28, "pulse", .16]]],
    gresille: [[[0, 3800, 1800, .13, "bruit", .24], [0, 420, 260, .08, "tri", .14]]],
    charge: [[[0, 220, 880, .42, "pulse", .2, 1], [0, 330, 1320, .42, "tri", .16, 1], [.42, n(81), n(81), .34, "pulse", .18], [.42, n(88), n(88), .34, "tri", .2]]],
    laser: [[[0, 2400, 220, .26, "pulse", .26], [0, 1200, 110, .3, "carre", .14], [0, 4000, 900, .18, "bruit", .14]]],
    boum: [[[0, 2200, 260, .42, "bruit", .46], [0, 190, 48, .36, "tri", .4], [0, 420, 120, .12, "carre", .12]]],
    touche: [[[0, 520, 260, .08, "carre", .22], [0, 2600, 2600, .02, "bruit", .16]]],
    alienMort: [[[0, 700, 1250, .06, "pulse", .22], [.055, 1250, 230, .17, "pulse", .24], [.05, 2600, 700, .14, "bruit", .28], [.14, 500, 180, .1, "tri", .16]]],
    tir: [[[0, 1100, 420, .07, "pulse", .13]]],
    bonus: [air([[72, .07], [76, .07], [79, .16]], "pulse", .24)],
    malus: [[[0, n(70), n(63), .16, "carre", .25], [.14, n(63), n(56), .24, "carre", .25]]],
    vie: [air([[76, .08], [79, .08], [88, .08], [84, .08], [86, .08], [91, .26]], "pulse", .22)],
    gagne: [[[0, n(72), n(72), .13, "pulse", .2], [.12, n(76), n(76), .13, "pulse", .2], [.24, n(79), n(79), .13, "pulse", .2], [.36, n(84), n(84), .5, "pulse", .2], [.36, n(76), n(76), .5, "tri", .18], [.36, n(60), n(60), .5, "tri", .2]]],
    perdu: [air([[76, .1], [72, .1], [69, .24]], "tri", .36)],
    gameOver: [[[0, n(76), n(75), .24, "pulse", .2], [.22, n(74), n(73), .24, "pulse", .2], [.44, n(72), n(71), .24, "pulse", .2], [.68, n(69), n(57), .85, "pulse", .22], [.68, n(57), n(45), .85, "carre", .12]]],
    clic: [[[0, n(84), n(88), .035, "tri", .24]]],
    pause: [air([[81, .06], [76, .12]], "tri", .28)],
    reprise: [air([[76, .06], [81, .12]], "tri", .28)],
  };

  // Les navigateurs n'autorisent le son qu'après un toucher.
  function reveiller() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ctx = new A();
      const lim = ctx.createDynamicsCompressor(); lim.connect(ctx.destination);
      busE = ctx.createGain(); busE.gain.value = .9; busE.connect(lim);
      busM = ctx.createGain(); busM.gain.value = .5; busM.connect(lim);
      for (const k in BANQUE) sons[k] = BANQUE[k].map(melange);
    }
    if (ctx.state !== "running" && !document.hidden) ctx.resume();
    if (demande && demande !== piste) musique(demande);
  }
  const dernier = {};
  function jouer(nom, force) {
    if (!ctx || (!etat.effets && !force)) return;
    if (ctx.currentTime - (dernier[nom] ?? -1) < .03) return;      // pas de mitraillette avec plusieurs balles
    dernier[nom] = ctx.currentTime;
    const v = sons[nom], s = ctx.createBufferSource();
    s.buffer = v[Math.floor(Math.random() * v.length)]; s.connect(busE); s.start();
  }
  function couper() { if (source) { try { source.stop(); } catch {} source = null; } piste = null; }
  async function musique(nom) {
    demande = nom;
    if (!etat.musique) { couper(); return; }
    if (!ctx || piste === nom) return;
    couper(); piste = nom;
    try {
      pistes[nom] ??= fetch(`musique/${nom}.m4a`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then(b => new Promise((ok, ko) => ctx.decodeAudioData(b, ok, ko)));
      const b = await pistes[nom];
      if (piste !== nom || source) return;                         // on a changé d'écran entre-temps
      const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
      s.loopStart = BOUCLES[nom][0] / 44100; s.loopEnd = Math.min(b.duration, BOUCLES[nom][1] / 44100);
      s.connect(busM); s.start(); source = s;
    } catch { delete pistes[nom]; if (piste === nom) piste = null; }
  }
  return {
    etat, reveiller, jouer, musique, lire, ecrire,
    dormir() { ctx?.suspend(); },
    basculer(q) {
      etat[q] = !etat[q]; ecrire("bz_" + q, etat[q] ? "1" : "0");
      if (q === "musique") { if (etat.musique) musique(demande); else couper(); }
    },
    diag: () => ({ ctx: ctx?.state, piste, joue: !!source, boucle: source && [source.loopStart, source.loopEnd, source.buffer.duration] })
  };
})();
