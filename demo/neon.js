// Les briques s'allument sur la mélodie (comme BrickLights.swift sur iPhone) : chaque note allume une brique,
// puis la suivante passe la lumière à une voisine, vers le haut si la mélodie monte, vers le bas si elle descend.
// Seulement du dessin : la balle n'en sait rien. Les notes viennent de outils/notes_musique.py.
"use strict";
const Neon = (() => {
  let toutes = {}, piste = null, notes = [], suivante = 0, dernier = 0, hauteur = 0, sens = 1, ici = null, recentes = [];
  const doux = matchMedia("(prefers-reduced-motion: reduce)"), MARGE = 24;
  fetch("notes.json").then(r => r.ok ? r.json() : {}).then(j => { toutes = j; piste = null; }, () => {});

  function avancer(s) {
    const p = Son.position(); if (!p) return;
    if (p.piste !== piste) { piste = p.piste; notes = toutes[piste] || []; dernier = Infinity; }
    if (!notes.length) return;
    if (p.t < dernier - .3 || p.t > dernier + .5) { suivante = notes.findIndex(n => n[0] / 1000 >= p.t); if (suivante < 0) suivante = notes.length; dernier = p.t; }
    dernier = Math.max(dernier, p.t);
    let due = null; while (suivante < notes.length && notes[suivante][0] / 1000 <= p.t) due = notes[suivante++];
    if (due) jouer(due, briques.filter(k => !(k.apparait > t)), s);
  }
  const loin = (a, b) => Math.hypot((a.x - b.x) / pasX, (a.y - b.y) / pasY);
  function jouer([, h, f], l, s) {
    const k = choisir(h, l); if (!k) return;
    hauteur = h; ici = k; recentes.push(k); if (recentes.length > Math.min(5, l.length / 2)) recentes.shift();
    const force = .6 + .4 * f / 9;
    allumer(k, force, s, true);
    for (const v of l) if (v !== k) { const d = loin(v, k); if (d < 1.5) allumer(v, force * .42, s + .07); else if (d < 2.5) allumer(v, force * .18, s + .14); }
  }
  function choisir(h, l) {
    if (!ici || !briques.includes(ici)) return l[Math.floor(Math.random() * l.length)];
    const monte = Math.max(-7, Math.min(7, h - hauteur)) / 7; let mieux = null, note = Infinity;
    for (const k of l) {
      if (k === ici || recentes.includes(k)) continue;
      const dx = (k.x - ici.x) / pasX, dy = (ici.y - k.y) / pasY, d = Math.hypot(dx, dy), n = d - (dx * sens * .6 + dy * monte * 1.4) / Math.max(d, .01);
      if (n < note) { note = n; mieux = k; }
    }
    if (!mieux) return l[Math.floor(Math.random() * l.length)];
    const dx = mieux.x - ici.x; if (Math.abs(dx) > pasX * .5) sens = Math.sign(dx); else if (Math.random() < .5) sens = -sens;
    return mieux;
  }
  // Les grises (blindées, métal) brillent moins, pour ne pas les confondre avec la balle.
  const gris = k => k.type === "blindee" || k.type === "metal" || k.c === "#fafafa";
  function allumer(k, force, s, note) {
    const a = force * (gris(k) ? .45 : 1) * (doux.matches ? .45 : 1);
    if (!note && k.neon && eclat(k.neon, s) > a) return;
    k.neon = { s, a, note, d: doux.matches ? .6 : note ? .65 : .3 };
  }
  const eclat = (n, s) => { const q = (s - n.s) / n.d; return q < 0 || q > 1 ? 0 : n.a * (n.note ? 1 - q * q : Math.min(1, q * 6) * (1 - q)); };
  function tube(k) {                                   // préparé une fois par couleur et par taille
    return images[`n${k.c}${k.l | 0}x${k.h | 0}`] ??= (() => {
      const z = 2, i = document.createElement("canvas"); i.width = (k.l + 2 * MARGE) * z; i.height = (k.h + 2 * MARGE) * z;
      const g = i.getContext("2d"); g.scale(z, z); g.fillStyle = g.shadowColor = k.c; g.shadowBlur = MARGE * z * .9;
      g.beginPath(); if (g.roundRect) g.roundRect(MARGE, MARGE, k.l, k.h, Math.min(6, k.h / 2.4)); else g.rect(MARGE, MARGE, k.l, k.h);
      g.fill(); g.fill(); return i;
    })();
  }
  function dessiner(s) {
    c.globalCompositeOperation = "lighter";
    for (const k of briques) {
      const n = k.neon; if (!n || s < n.s) continue;
      const a = eclat(n, s); if (a <= 0) { if (s > n.s + n.d) k.neon = null; continue; }
      const q = s - n.s, vif = n.note && !doux.matches, z = vif ? 1 + .2 * Math.max(0, 1 - q / .4) : 1, r = vif && q < .25 ? .05 * Math.cos(q * 60) * (1 - q / .25) : 0;
      c.globalAlpha = Math.min(1, a); const l = (k.l + 2 * MARGE) * z, h = (k.h + 2 * MARGE) * z;
      if (r) { c.save(); c.translate(k.x, k.y); c.rotate(r); c.drawImage(tube(k), -l / 2, -h / 2, l, h); c.restore(); }
      else c.drawImage(tube(k), k.x - l / 2, k.y - h / 2, l, h);
    }
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
  }
  return { trame() {
    if (!briques.length || snip) return;
    const s = performance.now() / 1000;
    if (etat === "joue" || etat === "pret") avancer(s);
    dessiner(s);
  } };
})();
