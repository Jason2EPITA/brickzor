// Brickzor web : le dessin, les commandes et les écrans. Les règles sont dans moteur.js.
"use strict";
const $ = id => document.getElementById(id);
const POLICE = '"Avenir Next Condensed","sans-serif-condensed","Roboto Condensed","Arial Narrow",sans-serif';
const DESSINS = [
  [["11000000011", "11111111111", "10001110001", "10101110101", "10001110001", "11111011111", "01111111110", "00110001100"], "01100000110"],
  [["00000100000", "00011111000", "00111111100", "01100000110", "01111111110", "01111111110", "01010001010", "11000000011"], "01100000110"],
  [["00111111100", "01111111110", "11110001111", "11110101111", "11110001111", "01111111110", "10101010101", "10001010001"], "10101010101"]];
const cv = $("jeu"), c = cv.getContext("2d");
let ech = 1, avantPause = "pret", retourEditeur = false;
const entier = (k, d = 0) => { const v = parseInt(Son.lire(k), 10); return Number.isFinite(v) ? v : d; };

// ---------- Dessin ----------
const images = {};
// Android peut vider les images préparées (arrière-plan, mémoire) : on les refait à chaque partie et au retour.
function oublierImages() { for (const k in images) delete images[k]; }
function halo(k, cle) {                          // halo préparé une fois : bien plus léger que des ombres en direct
  return images[cle] ??= (() => { const i = document.createElement("canvas"); i.width = i.height = 96; const g = i.getContext("2d"), d = g.createRadialGradient(48, 48, 0, 48, 48, 48); d.addColorStop(0, k); d.addColorStop(1, "transparent"); g.fillStyle = d; g.fillRect(0, 0, 96, 96); return i; })();
}
function imageAlien(n, pose, k) {
  return images[`a${n}${pose}${k}`] ??= (() => {
    const p = 4, z = 4, i = document.createElement("canvas"); i.width = (11 * p + 16) * z; i.height = (8 * p + 16) * z;
    const g = i.getContext("2d"), [lignes, autre] = DESSINS[n], l = pose ? [...lignes.slice(0, 7), autre] : lignes; g.scale(z, z); g.fillStyle = k;
    for (const flou of [12, 0]) { g.shadowColor = k; g.shadowBlur = flou; l.forEach((s, y) => [...s].forEach((v, x) => { if (v === "1") g.fillRect(8 + x * p, 8 + y * p, p + .1, p + .1); })); }
    return i;
  })();
}
function rond(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); }
function boite(x, y, l, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x - l / 2, y - h / 2, l, h, r); else c.rect(x - l / 2, y - h / 2, l, h); }
function ecrire(s, x, y, taille, k, al = "center", poids = 800) { c.font = `${poids} ${taille}px ${POLICE}`; c.fillStyle = k; c.textAlign = al; c.textBaseline = "middle"; c.fillText(s, x, y); }
function ecrireCale(s, x, y, taille, k, poids) { c.font = `${poids || 800} ${taille}px ${POLICE}`; const m = c.measureText(s).width; ecrire(s, x, y, Math.min(taille, taille * (W - 24) / m), k, "center", poids); }

// Deux passages : le corps, puis le signe, pour que la lumière des néons passe entre les deux.
function dessinerBrique(k, signe) {
  const q = k.apparait > t ? 1 - (k.apparait - t) / .7 : k.ne ? Math.min(1, (t - k.ne) / .25) : 1;
  const x = k.x + (k.choc && t - k.choc < .09 ? Math.sin((t - k.choc) * 140) * 2 : 0), coin = Math.min(6, k.h / 2.4);
  let z = k.ne ? .1 + .9 * q : 1; if (k.super) z *= 1.03 + .03 * Math.sin(t * 6);
  c.globalAlpha = q; const l = k.l * z, h = k.h * z;
  if (!signe) {
  if (k.type === "tresor" || k.super) { boite(x, k.y, l + 7, h + 7, coin + 3); c.fillStyle = k.c + (Math.sin(t * 5) > 0 ? "55" : "40"); c.fill(); }
  boite(x, k.y, l, h, coin); c.fillStyle = k.c; c.fill(); c.strokeStyle = k.bord; c.lineWidth = k.type === "metal" ? 1.5 : 1; c.stroke();
  c.globalAlpha = 1; return; }
  if (k.type === "metal") {                      // un reflet et deux rivets : ça se voit qu'elle ne casse pas
    c.fillStyle = "#ffffff38"; c.fillRect(x - l / 2 + 4, k.y - h / 2 + 3, l - 8, 2.5); c.fillStyle = "#22262f";
    for (const s of [-1, 1]) { rond(x + s * (l / 2 - 5), k.y + 1, 1.8); c.fill(); }
  } else if (k.type === "alien") { const o = Math.max(3, h * .24); c.fillStyle = "#0a0a0ad9"; for (const s of [-1, 1]) c.fillRect(x + s * l * .17 - o / 2, k.y - h * .06 - o / 2, o, o); }
  else if (k.don && h > 9) ecrire(BONUS[k.don].b, x, k.y + 1, Math.min(15, h * .68), k.type === "piege" ? "#fff" : "#1a1408", "center", 900);
  else if (k.super) ecrire("★ SUPER ★", x, k.y + 1, 15, "#141414");
  if (k.fele) { c.beginPath(); c.moveTo(x - 6, k.y - h * .45); c.lineTo(x + 2, k.y - 2); c.lineTo(x - 3, k.y + 3); c.lineTo(x + 5, k.y + h * .45); c.strokeStyle = "#ffffffb3"; c.lineWidth = 1; c.stroke(); }
  c.globalAlpha = 1;
}
function dessinerCible(k) {
  const q = Math.min(1, (t - k.ne) / .2), r = k.r * (.3 + .7 * q), h = ((t - k.ne) % 1.25) / 1.1;
  if (h < 1) { rond(k.x, k.y, k.r * (1 + 1.1 * h)); c.globalAlpha = .55 * (1 - h); c.strokeStyle = k.c; c.lineWidth = 2; c.stroke(); }
  c.globalAlpha = q; for (const [z, f] of [[1, k.c], [.66, "#fff"], [.32, k.c]]) { rond(k.x, k.y, r * z); c.fillStyle = f; c.fill(); }
  rond(k.x, k.y, r); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
}
function dessinerPapier(e, q) {                  // la cible en papier se déchire en deux et tombe
  for (const s of [-1, 1]) {
    c.save(); c.translate(e.x, e.y); c.rotate(e.a);
    const o = Math.min(1, q / .2), f = Math.max(0, (q - .2) / .8);
    c.translate(s * e.r * (.55 * o + .5 * f), -e.r * .12 * o + (e.r * 1.6 + 90) * f * f); c.rotate(s * (.42 * o - .5 * Math.sin(f * 4)));
    c.globalAlpha = Math.min(1, (1 - q) * 2.2); c.beginPath(); c.moveTo(0, -e.r * 1.2);
    for (let i = 1; i <= 10; i++) c.lineTo((i % 2 ? .1 : -.06) * e.r, e.r * (-1.2 + .24 * i));
    c.lineTo(s * e.r * 1.5, e.r * 1.2); c.lineTo(s * e.r * 1.5, -e.r * 1.2); c.closePath(); c.clip();
    for (const [z, k] of [[1, e.c], [.66, "#f5f0e0"], [.32, e.c]]) { rond(0, 0, e.r * z); c.fillStyle = k; c.fill(); }
    c.restore();
  }
  c.globalAlpha = 1;
}
function dessinerBoss() {
  const b = boss, q = t - b.t0; let x = b.x, y = b.y, z = 1, k = couleurBoss(), a = 1;
  if (b.blanc > t) { k = "#ffffff"; z = .93; }
  if (b.gonfle) { z = 1 + .7 * (t - b.gonfle); k = ALIEN; }
  if (b.humeur === "colere" && q > .45) { const d = 1 + (q - .45) * 4.8; x += Math.floor(t * 50) % 2 ? d : -d; }
  else if (b.humeur === "colere" && q < .23) y -= 16 * Math.sin(q / .23 * Math.PI);
  if (b.humeur === "mort") { if (q < 1.1) a = Math.floor(q / .06) % 2 ? .25 : 1; else { const s = Math.min(1, (q - 1.1) / .4); z = 1 + .9 * s; a = 1 - s; } }
  if (b.humeur === "colere") for (let i = 0; i < 5; i++) { const s = (q - .45 - .27 * i) / .34; if (s > 0 && s < 1) { rond(b.x, b.y, 150 * (1 - .75 * s)); c.globalAlpha = s * .9; c.strokeStyle = "#ff401a"; c.lineWidth = 3; c.stroke(); } }
  c.globalAlpha = a; c.drawImage(imageAlien(2, Math.floor(t * 2) % 2, k), x - 105 * z, y - 84 * z, 210 * z, 168 * z); c.globalAlpha = 1;
  if (b.humeur === "colere" && q < .65) ecrire("!", x + 84, y - 20, 60, OR);
  if (b.humeur === "entree" || b.humeur === "mort") return;
  const l = W * .6, f = Math.max(0, b.pv / b.max); boite(W / 2, haut + 14, l, 12, 6); c.fillStyle = "#1a1a1ae6"; c.fill(); c.strokeStyle = ENNEMI + "80"; c.lineWidth = 1; c.stroke();
  c.fillStyle = f > .5 ? ENNEMI : f > .25 ? "#ff991a" : OR; c.fillRect(W / 2 - l / 2 + 3, haut + 10.5, (l - 6) * f, 7);
}
function bordBave(b, x, colle, coule) {
  const u = x / b.L, g = b.graine, r = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6)) * b.h;
  let hautB = -r * (.9 + .1 * Math.sin(u * 6 + g) + .05 * Math.sin(u * 13 + g * 2)), bas = r * (.88 + .1 * Math.sin(u * 7 + g * 3) + .05 * Math.sin(u * 15 + g));
  const fin = Math.min(1, r / (b.h * .35));
  for (const s of b.pend) bas += s.h * Math.exp(-(((x - s.x) / s.l) ** 2)) * colle * colle * fin;
  if (coule <= 0) return [hautB, bas];
  const loin = H - b.cy + b.h + 60; let retard = .1 + .04 * Math.sin(u * 5 + g);
  for (const s of b.colle) retard += s.h * Math.exp(-(((x - s.x) / s.l) ** 2));
  hautB += (Math.max(0, coule - retard) / .72) ** 2 * loin; bas += (Math.max(0, coule - .03 * (1 + Math.sin(u * 9 + g))) / .8) ** 2 * loin;
  return [Math.min(hautB, bas), bas];
}
function dessinerBave() {
  const b = bave, q = t - b.t0; if (q > 2.84) { bave = null; return; }
  const p = Math.min(1, q / .24), e = 1 - (1 - p) ** 2, z = (.12 + .88 * e) * (p < 1 ? 1 : 1 + .07 * Math.max(0, 1 - (q - .24) / .14));
  const x0 = b.x + (b.cx - b.x) * e, y0 = b.y + (b.cy - b.y) * e, colle = borne(q - .24, 0, 1), coule = q - 1.24, pts = [];
  for (let x = -b.L; x <= b.L; x += 5) pts.push([x, ...bordBave(b, x, colle, coule)]);
  for (const [bord, k] of [[5, "#217a1f"], [0, "#6be63d"]]) {
    c.beginPath(); for (const [x, h, s] of pts) c.lineTo(x0 + x * z * (1 + bord / b.L), y0 + h * z - (s - h > 1 ? bord : 0));
    for (const [x, h, s] of [...pts].reverse()) c.lineTo(x0 + x * z * (1 + bord / b.L), y0 + s * z + (s - h > 1 ? bord : 0)); c.fillStyle = k; c.fill();
  }
  if (p < 1) return;
  for (const o of b.bulles) { const [h, s] = bordBave(b, o.x, colle, coule); if ((s - h) * Math.min(o.n, 1 - o.n) < o.r) continue; c.beginPath(); c.ellipse(x0 + o.x * z, y0 + h + (s - h) * (1 - o.n), o.r, o.r * .85, 0, 0, 7); c.fillStyle = "#ccff9e80"; c.fill(); }
  for (const g of b.gouttes) {
    const f = Math.max(0, coule - g.a) / g.d, y = g.y + 10 * colle + f * f * (H - g.y + 130);
    c.beginPath(); c.moveTo(g.x, y - g.q); c.bezierCurveTo(g.x + g.r * .25, y - g.q * .45, g.x + g.r, y - g.r * 1.3, g.x + g.r, y); c.arc(g.x, y, g.r, 0, Math.PI); c.bezierCurveTo(g.x - g.r, y - g.r * 1.3, g.x - g.r * .25, y - g.q * .45, g.x, y - g.q);
    c.fillStyle = "#6be63d"; c.fill(); c.strokeStyle = "#217a1f"; c.lineWidth = 1.5; c.stroke();
  }
}
function dessinerAlien(a) {
  const k = a.blanc > t ? "#ffffff" : a.feu > 0 ? FEU : ALIEN, z = 1 - .65 * (a.naissance / .4), l = 60 * z, h = 48 * z;
  if (a.feu > 0) for (let i = -2; i <= 2; i++) {
    const fh = 28 + Math.sin(t * 17 + i * 2) * 9, x = a.x + i * 7.5;
    for (const [q, kf] of [[1, "#ff7a1a"], [.5, "#ffdb52"]]) { c.beginPath(); c.moveTo(x - 8 * q, a.y - 5); c.quadraticCurveTo(x - 8 * q, a.y - 5 - fh * .72 * q, x, a.y - 5 - fh * q); c.quadraticCurveTo(x + 8 * q, a.y - 5 - fh * .72 * q, x + 8 * q, a.y - 5); c.fillStyle = kf; c.fill(); }
  }
  c.globalAlpha = 1 - a.naissance / .4; c.drawImage(imageAlien(a.dessin, Math.floor(t * 2) % 2, k), a.x - l / 2, a.y - h / 2, l, h); c.globalAlpha = 1;
}
function dessinerBalle(b) {
  const chaud = b.charge || b.perce, feu = enFeu(b);
  if (chaud || b.flamme || feu) { const r = chaud ? 24 : feu ? 22 : 17; c.drawImage(halo(chaud ? "#fff0b8" : "#ff8a1f", chaud ? "h2" : "h1"), b.x - r, b.y - r, r * 2, r * 2); }
  rond(b.x, b.y, R); c.fillStyle = chaud ? "#fff5cc" : feu ? FEU : "#fafaff"; c.fill(); if (feu) { c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.stroke(); }
}

function dessiner() {
  c.setTransform(ech, 0, 0, ech, 0, 0); c.clearRect(0, 0, W, H);
  if (etat === "menu") return;
  c.save();
  if (secousse > .3) { c.translate(alea(-secousse, secousse), alea(-secousse, secousse)); if (etat !== "pause") secousse *= .86; }
  const acier = c.createLinearGradient(0, 0, 0, haut + 6); acier.addColorStop(0, "#d5dbe8"); acier.addColorStop(1, "#8790a6");
  c.fillStyle = "#a3adc2"; c.fillRect(0, haut, BARRE, H - haut); c.fillRect(W - BARRE, haut, BARRE, H - haut); c.fillStyle = acier; c.fillRect(0, haut - BARRE, W, BARRE);
  if (boss?.humeur === "colere") { c.fillStyle = `rgba(0,0,0,${.55 * Math.min(1, (t - boss.t0) / .4)})`; c.fillRect(BARRE, haut, W - 2 * BARRE, H - haut); }

  for (const k of briques) dessinerBrique(k);
  Neon.trame();
  for (const k of briques) dessinerBrique(k, true);
  if (snip) for (const k of [snip.cible, snip.or]) if (k) dessinerCible(k);
  for (const k of capsules) { const b = BONUS[k.type]; boite(k.x, k.y, 42, 20, 10); c.fillStyle = "#141414f2"; c.fill(); c.strokeStyle = b.c + "55"; c.lineWidth = 6; c.stroke(); c.strokeStyle = b.c; c.lineWidth = 2; c.stroke(); ecrire(b.b, k.x, k.y + 1, 15, b.c); }
  for (const s of tirs) {
    const r = s.gros ? 10 * (1.12 + .12 * Math.sin(t * 12)) : 4; c.drawImage(halo(s.gros ? "#ff8014cc" : "#ff596baa", s.gros ? "t2" : "t1"), s.x - r * 3, s.y - r * 3, r * 6, r * 6);
    rond(s.x, s.y, r); c.fillStyle = s.gros ? "#ff8014" : ENNEMI; c.fill(); if (s.gros) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); }
  }
  aliens.forEach(dessinerAlien);
  if (boss && boss.humeur !== "entree") dessinerBoss();

  const y = raqY(), v = t - invuln < 1.5 && Math.floor(t * 8) % 2 ? .4 : 1;
  if (feuEnAttente || balles.some(b => b.charge && !b.arme && !b.perce)) { const q = .5 + .5 * Math.sin(t * 7); boite(raq.x, y, raq.l + 26 + q * 8, RAQ_H + 22 + q * 4, 20); c.strokeStyle = feuEnAttente ? `rgba(255,140,31,${.95 - .6 * q})` : `rgba(255,242,204,${.95 - .6 * q})`; c.lineWidth = 2.5; c.stroke(); }
  c.globalAlpha = v; boite(raq.x, y, raq.l, RAQ_H, RAQ_H / 2); c.fillStyle = raq.rouge > t ? ENNEMI : CYAN; c.fill(); c.globalAlpha = 1;
  balles.forEach(dessinerBalle);

  effets = effets.filter(e => t - e.t0 < e.d);
  for (const e of effets) {
    const q = borne((t - e.t0) / e.d, 0, 1); c.globalAlpha = 1 - q;
    if (e.g === "braise") { rond(e.x + e.vx * (t - e.t0), e.y + e.vy * (t - e.t0), e.r * (1 - q * .8)); c.fillStyle = e.c; c.fill(); }
    else if (e.g === "trace") { const r = 17 * (1 - q * .9); c.drawImage(halo(e.c, e.c === "#fff0b8" ? "h2" : "h1"), e.x - r, e.y - r, r * 2, r * 2); }
    else if (e.g === "anneau") { rond(e.x, e.y, 8 + (e.r - 8) * q); c.strokeStyle = e.c; c.lineWidth = 4; c.stroke(); }
    else if (e.g === "papier") dessinerPapier(e, q);
    else { boite(e.x, e.y, e.l * (1 - q), e.h * (1 - q), 4); c.fillStyle = e.c; c.fill(); }
  }
  c.globalAlpha = 1; if (bave) dessinerBave(); c.restore();
  if (boss?.humeur === "entree") dessinerEntree();
  dessinerInfos();
}
function dessinerEntree() {
  const q = t - boss.t0, s = q - ENTREE; c.fillStyle = `rgba(0,0,0,${.6 * Math.min(1, q / .5, Math.max(0, (POSE - q) / .6))})`; c.fillRect(0, 0, W, H);
  for (const [d, a] of [[0, .45], [.8, .3]]) if (s > d && s < d + .5) { c.fillStyle = `rgba(255,89,107,${a * (1 - (s - d) / .5)})`; c.fillRect(0, 0, W, H); }
  if (s > 0) dessinerBoss();
  if (s > 0 && s < 2.7) { const z = s < .4 ? s / .4 : s > 2.35 ? 1 + (s - 2.35) * 1.5 : 1 + .06 * Math.sin((s - .4) * 10); c.globalAlpha = s > 2.35 ? 1 - (s - 2.35) / .35 : Math.min(1, s / .25); ecrire("⚠\uFE0E BOSS ⚠\uFE0E", W / 2, H / 2 - 90, 56 * z, ENNEMI, "center", 900); c.globalAlpha = 1; }
}
function dessinerInfos() {
  const h1 = haut - 44, h2 = haut - 19;
  ecrire(snip ? `REBONDS  ${snip.points}` : `SCORE  ${score}`, 62, h1, 19, TEXTE, "left"); ecrire(`♥\uFE0E ${vies}`, W - 18, h1, 19, VIE, "right");
  if (snip) ecrire(`NIV ${snip.niveau}`, W / 2 + 40, h1, 19, CYAN, "center"); else if (mode === "arcade") ecrire(`VAGUE ${vague}`, W / 2 + 50, h1, 19, CYAN, "center");
  if (snip) { if (snip.serie > 1) ecrire(`SÉRIE ×${snip.serie} 🔥`, 62, h2, 20, couleurSerie(snip.serie), "left"); }
  else if (combo > 1) ecrire(`COMBO ×${combo}${combo >= 10 ? " 🔥" : ""}`, 62, h2, 20, couleurCombo(combo), "left");
  let x = W - 30;
  for (const k in minuteurs) {
    const m = minuteurs[k], r = 1 - (t - m.t0) / m.d; if (r <= 0) { delete minuteurs[k]; continue; }
    c.beginPath(); c.arc(x, h2 - 1, 12, -Math.PI / 2, -Math.PI / 2 + r * 2 * Math.PI); c.strokeStyle = m.c; c.lineWidth = 3; c.stroke(); ecrire(m.b, x, h2, 11, m.c); x -= 34;
  }
  textes = textes.filter(e => t - e.t0 < e.d);
  for (const e of textes) { const q = (t - e.t0) / e.d; c.globalAlpha = 1 - q * q; c.font = `800 ${e.taille}px ${POLICE}`; const m = c.measureText(e.s).width / 2 + 10; ecrire(e.s, borne(e.x, m, W - m), e.y - 32 * q, e.taille, e.c); }
  c.globalAlpha = 1;
  if (banniere) {
    const b = banniere, d = b.g ? 1.25 : 2, q = t - b.t0; if (q > d) banniere = null;
    else {
      c.globalAlpha = borne(Math.min(q / .18, (d - q) / .4), 0, 1); const y = b.g ? raqY() - 120 : H / 2 - 60;   // au Sniper : sous la zone des cibles
      if (b.serie > 1) ecrire(`SÉRIE ×${b.serie} 🔥`, W / 2, y - 80, 21, couleurSerie(b.serie)); if (b.bravo) ecrire(b.bravo[0], W / 2, y - 44, 25, b.bravo[1]);
      ecrireCale(b.a, W / 2, y, b.g ? 50 : 30, b.g ? "#fff" : b.c || CREME); if (b.b) ecrireCale(b.b, W / 2, y + (b.g ? 38 : 30), 17, TEXTE, 600); c.globalAlpha = 1;
    }
  }
  if (titre && etat !== "pause") {
    const y = Math.max(H / 2, Math.min(raqY() - 110, 46 + briques.reduce((m, k) => Math.max(m, k.y), 0)));
    ecrireCale(titre.a, W / 2, y, 36, "#fff", 900); if (titre.n) ecrireCale(titre.n.toUpperCase(), W / 2, y + 30, 19, CYAN); ecrireCale(titre.b, W / 2, y + (titre.n ? 58 : 34), 17, TEXTE, 600);
  }
}

// ---------- Boucle ----------
const PAS = 1 / 240;
let avant = 0, reste = 0, traceT = 0;
const touches = new Set();
function trame(dt) {                             // une image de jeu ; dt en secondes
  if (etat !== "joue" && etat !== "pret") { if (etat === "fin") t += dt; return; }
  const sens = (touches.has("ArrowRight") ? 1 : 0) - (touches.has("ArrowLeft") ? 1 : 0);
  if (sens) { raq.x += sens * 520 * dt; bornerRaq(); }
  if (dt > 0) raq.v = raq.v * .4 + (raq.x - raq.dx) / dt * .6; raq.dx = raq.x;
  if (etat === "pret") { t += dt; if (boss) boss.t0 += dt; for (const b of balles) { b.x = raq.x; b.y = raqY() - 26; } return; }
  reste += dt;
  while (reste >= PAS && etat === "joue") { reste -= PAS; avancer(PAS); }
  if (etat !== "joue") { reste = 0; return; }
  if (t - traceT > .016) { traceT = t; let n = 0; for (const b of balles) if (brulante(b) && n++ < 12) effets.push({ g: "trace", x: b.x + alea(-4, 4), y: b.y + alea(-4, 4), c: b.charge || b.perce ? "#fff0b8" : "#ff8a1f", t0: t, d: .3 }); }
}
function boucle(ms) { const dt = Math.min(.05, (ms - avant) / 1000 || 0); avant = ms; trame(dt); dessiner(); requestAnimationFrame(boucle); }

function mesurer() {
  const r = $("scene").getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1); if (!r.width) return;
  const l = Math.round(r.width * d), h = Math.round(r.height * d);
  if (cv.width !== l || cv.height !== h) { cv.width = l; cv.height = h; }
  ech = l / W; H = h / ech;
  if (etat === "menu" || etat === "fin") haut = 72 + (parseFloat(getComputedStyle($("menu")).paddingTop) - 20 || 0) * W / r.width;
  window.Editeur?.redimensionner();
}

// ---------- Commandes ----------
let doigt = null, doigtX = 0;
cv.addEventListener("pointerdown", e => { Son.reveiller(); if (doigt !== null) return; doigt = e.pointerId; doigtX = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch {} });
cv.addEventListener("pointermove", e => {
  if (etat !== "joue" && etat !== "pret") return;
  const r = cv.getBoundingClientRect();
  if (e.pointerType === "mouse") raq.x = (e.clientX - r.left) * W / r.width;
  else if (e.pointerId === doigt) { raq.x += (e.clientX - doigtX) * W / r.width; doigtX = e.clientX; } else return;
  bornerRaq();
});
const lever = lance => e => { if (e.pointerId !== doigt) return; doigt = null; if (lance) lancer(); };
cv.addEventListener("pointerup", lever(true)); cv.addEventListener("pointercancel", lever(false));
addEventListener("keydown", e => {
  if (e.target.matches?.("input,textarea")) return;
  if (e.key.startsWith("Arrow")) touches.add(e.key);
  if (e.key === " " && etat === "pret") { e.preventDefault(); Son.reveiller(); lancer(); }
  if (e.key === "Escape") { if (etat === "pause") reprendre(); else pauser(); }
});
addEventListener("keyup", e => touches.delete(e.key));

// ---------- Écrans ----------
const ECRANS = ["menu", "niveaux", "arcade", "editeur", "pause", "fin"];
let ecran = "menu";
function montrer(id) {                           // id = null : rien par-dessus le jeu
  ecran = id; for (const k of ECRANS) $(k).hidden = k !== id;
  $("btnPause").hidden = id !== null;
  if (id !== "menu" && history.state !== "jeu") history.pushState("jeu", "");
}
const etoilesDe = e => "★".repeat(e) + "☆".repeat(3 - e);
// Le plus haut niveau ouvert, en comptant ceux finis dans la démo à trois niveaux.
function debloque() { let n = entier("bz_debloque", 1); for (let i = 1; i < NB_NIVEAUX; i++) if (entier("bz_etoiles" + i, -1) >= 0) n = Math.max(n, i + 1); return borne(n, 1, NB_NIVEAUX); }
function accueil() {
  etat = "menu"; retourEditeur = false; montrer("menu"); Son.musique("menu");
  const n = debloque(), total = NIVEAUX.reduce((s, _, i) => s + Math.max(0, entier("bz_etoiles" + (i + 1), 0)), 0);
  $("record").textContent = entier("bz_record").toLocaleString("fr-FR"); $("totalEtoiles").textContent = `★ ${total}/${NB_NIVEAUX * 3}`;
  $("btnJouer").firstChild.data = n > 1 ? "CONTINUER" : "JOUER"; $("sousJouer").textContent = n === NB_NIVEAUX ? "BOSS FINAL" : `NIVEAU ${n}`; $("btnJouer").onclick = () => jouer(n);
}
function ecranNiveaux() {
  etat = "menu"; retourEditeur = false; montrer("niveaux"); Son.musique("menu");
  const max = debloque();
  $("grilleNiveaux").replaceChildren(...NIVEAUX.map((k, i) => {
    const n = i + 1, b = document.createElement("button"), s = document.createElement("small"), e = entier("bz_etoiles" + n, -1), final = n === NB_NIVEAUX;
    b.append(final ? "BOSS" : String(n), s); b.classList.toggle("boss", !!k.boss); b.disabled = n > max; s.textContent = b.disabled ? "🔒" : etoilesDe(Math.max(0, e));
    b.setAttribute("aria-label", (final ? "Boss final" : `Niveau ${n}, ${k.nom}`) + (b.disabled ? ", verrouillé" : "")); b.onclick = () => jouer(n); return b;
  }));
  Editeur.listerPerso();
}
function ecranArcade() {
  montrer("arcade"); const v = entier("bz_arcade"), s = entier("bz_sniper");
  $("recArcade").textContent = v ? `Record : ${phraseVagues(v)}, ${entier("bz_arcadePts").toLocaleString("fr-FR")} points` : "Pas encore de record";
  $("recSniper").textContent = s ? `Record : niveau ${s}, ${entier("bz_sniperPts")} rebonds` : "Pas encore de record";
}
const phraseVagues = n => n + (n > 1 ? " vagues terminées" : " vague terminée");

// ---------- Parties ----------
function demarrer(garder) {
  Son.reveiller(); Son.jouer("clic"); oublierImages();
  if (garder) vies = Math.min(5, vies + 1); else { score = 0; vies = 3; vague = 1; }
  etat = "menu"; montrer(null); mesurer(); commencer(); touches.clear(); doigt = null;
  if (mode === "arcade") { Son.musique("arcade"); Son.tempo(tempoArcade()); } else Son.musique(musiqueDuNiveau());
}
function jouer(n, garder) { mode = "campagne"; niveau = n; demarrer(garder); }
function jouerMode(m) { mode = m; demarrer(); }
function jouerPerso(p, depuisEditeur) { mode = "perso"; perso = p; retourEditeur = !!depuisEditeur; demarrer(); }
const rejouer = () => demarrer();
function quitterPartie() { if (mode === "perso") { if (retourEditeur) { etat = "menu"; montrer("editeur"); Son.musique("menu"); Editeur.redimensionner(); } else ecranNiveaux(); } else if (mode === "campagne") accueil(); else { accueil(); ecranArcade(); } }

quandFini = (gagne, bonus, e) => {
  const lignes = []; let nom = "GAME OVER", total = score, libelle = "SCORE", record = false;
  const dernier = gagne && mode === "campagne" && niveau === NB_NIVEAUX;
  if (mode === "campagne") {
    if (score > entier("bz_record")) { record = entier("bz_record") > 0; Son.ecrire("bz_record", score); }
    if (gagne) { Son.ecrire("bz_etoiles" + niveau, Math.max(e, entier("bz_etoiles" + niveau, -1))); Son.ecrire("bz_debloque", Math.max(debloque(), Math.min(NB_NIVEAUX, niveau + 1))); nom = dernier ? "BRICKZOR TERMINÉ !" : `NIVEAU ${niveau} RÉUSSI`; }
  } else if (mode === "perso") { if (gagne) nom = "NIVEAU RÉUSSI"; }
  else if (mode === "arcade") {
    const v = vague - 1; lignes.push(phraseVagues(v));
    if (v > entier("bz_arcade") || (v && v === entier("bz_arcade") && score > entier("bz_arcadePts"))) { record = true; Son.ecrire("bz_arcade", v); Son.ecrire("bz_arcadePts", score); }
  } else {
    libelle = "REBONDS"; total = snip.points; nom = `NIVEAU ${snip.niveau}`; if (snip.mieux > 1) lignes.push(`Meilleure série : ×${snip.mieux}`);
    const a = entier("bz_sniper"); if (snip.niveau > a || (snip.niveau === a && snip.points < entier("bz_sniperPts"))) { record = snip.niveau > 1; Son.ecrire("bz_sniper", snip.niveau); Son.ecrire("bz_sniperPts", snip.points); }
  }
  if (bonus) lignes.unshift(`Combo ×${combo} : +${bonus}`);
  if (dernier) lignes.push("Tu as battu le boss final. Bravo !");
  if (record) { lignes.push("★ NOUVEAU RECORD ★"); setTimeout(() => Son.jouer("record"), gagne ? 900 : 1700); }
  $("etoiles").hidden = !gagne || mode === "perso"; $("etoiles").textContent = etoilesDe(e); $("etoiles").setAttribute("aria-label", `${e} étoiles sur 3`);
  $("finTitre").textContent = nom; $("finDetail").textContent = lignes.join("\n"); $("finDetail").hidden = !lignes.length;
  $("finLibelle").textContent = libelle; $("finScore").textContent = total.toLocaleString("fr-FR");
  $("btnSuite").hidden = !gagne || mode !== "campagne" || dernier; $("btnFinAccueil").textContent = retourEditeur ? "ÉDITEUR" : mode === "perso" ? "NIVEAUX" : mode === "campagne" ? "ACCUEIL" : "RETOUR";
  Son.tempo(1); montrer("fin");
};
function pauser() {
  if (etat !== "joue" && etat !== "pret") return;
  avantPause = etat; etat = "pause"; touches.clear(); doigt = null; Son.jouer("pause"); reglagesSon(); $("btnAccueil").textContent = retourEditeur ? "ÉDITEUR" : "QUITTER"; montrer("pause");
}
function reprendre() { etat = avantPause; raq.dx = raq.x; montrer(null); Son.reveiller(); Son.jouer("reprise"); }
function reglagesSon() {
  const m = Son.etat.musique ? "ON" : "OFF"; $("btnMusique").textContent = "♪ " + m; $("btnM").textContent = "MUSIQUE " + m; $("btnE").textContent = "EFFETS " + (Son.etat.effets ? "ON" : "OFF");
}
// Le bouton retour d'Android ferme d'abord ce qui est ouvert, au lieu de quitter le jeu.
addEventListener("popstate", () => {
  const rester = () => history.pushState("jeu", "");
  if (!$("dialogue").hidden) { fermerDialogue(); if (ecran !== "menu") rester(); }
  else if (etat === "joue" || etat === "pret") { pauser(); rester(); }
  else if (ecran === "pause" || ecran === "fin") { quitterPartie(); if (ecran !== "menu") rester(); }
  else if (ecran !== "menu") accueil();
});
const versMenu = () => { Son.jouer("clic"); if (history.state === "jeu") history.back(); else accueil(); };

// ---------- Petites fenêtres ----------
// choix : [texte, action, style] ; champ : { valeur, aide, long }
function dialogue(nom, message, boutons, champ) {
  $("dTitre").textContent = nom; $("dMessage").textContent = message || ""; $("dMessage").hidden = !message;
  const z = $("dChamp"); z.hidden = !champ; z.value = champ?.valeur || ""; z.placeholder = champ?.aide || ""; z.rows = champ?.long ? 5 : 1; z.setAttribute("aria-label", nom);
  $("dBoutons").replaceChildren(...boutons.map(([s, f, k]) => { const b = document.createElement("button"); b.className = "neon " + (k || "cyan"); b.textContent = s; b.onclick = () => { Son.jouer("clic"); const v = z.value; fermerDialogue(); f?.(v); }; return b; }));
  $("dialogue").hidden = false; if (history.state !== "jeu") history.pushState("jeu", "");
}
function fermerDialogue() { $("dialogue").hidden = true; document.activeElement?.blur?.(); }
let bulleT;
function bulle(s) { $("bulle").textContent = s; $("bulle").hidden = false; clearTimeout(bulleT); bulleT = setTimeout(() => $("bulle").hidden = true, 2600); }

$("btnPause").onclick = pauser; $("btnReprendre").onclick = reprendre;
$("btnRecommencer").onclick = $("btnRejouer").onclick = rejouer;
$("btnSuite").onclick = () => jouer(niveau + 1, true);
$("btnAccueil").onclick = $("btnFinAccueil").onclick = () => { Son.jouer("clic"); quitterPartie(); };
$("btnNiveaux").onclick = () => { Son.jouer("clic"); ecranNiveaux(); };
$("btnArcade").onclick = () => { Son.jouer("clic"); ecranArcade(); };
$("btnEditeur").onclick = () => { Son.jouer("clic"); Editeur.ouvrir(); };
$("jouerArcade").onclick = () => jouerMode("arcade"); $("jouerSniper").onclick = () => jouerMode("sniper");
for (const b of document.querySelectorAll(".retour")) b.onclick = versMenu;
$("btnMusique").onclick = $("btnM").onclick = () => { Son.reveiller(); Son.basculer("musique"); Son.jouer("clic"); reglagesSon(); };
$("btnE").onclick = () => { Son.basculer("effets"); Son.jouer("clic"); reglagesSon(); };
document.addEventListener("pointerup", () => Son.reveiller());
document.addEventListener("visibilitychange", () => { if (document.hidden) { pauser(); window.Editeur?.garderBrouillon(); Son.dormir(); } else { oublierImages(); Son.reveiller(); } });
document.addEventListener("contextmenu", e => { if (!e.target.matches("input,textarea")) e.preventDefault(); });

// ---------- Installation sur l'écran d'accueil ----------
const installe = matchMedia("(display-mode: standalone),(display-mode: fullscreen)").matches || navigator.standalone;
let invite = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; $("btnInstaller").hidden = false; });
addEventListener("appinstalled", () => { invite = null; $("btnInstaller").hidden = true; bulle("C'est installé ! Brickzor est sur ton écran d'accueil."); toutGarder(); });
if (!installe && /Android|iPhone|iPad/.test(navigator.userAgent)) $("btnInstaller").hidden = false;
$("btnInstaller").onclick = async () => {
  Son.jouer("clic");
  if (invite) { const i = invite; invite = null; i.prompt(); await i.userChoice; return; }
  dialogue("INSTALLER BRICKZOR", /iPhone|iPad/.test(navigator.userAgent) ? "Dans Safari, touche Partager, puis « Sur l'écran d'accueil »." : "Ouvre le menu ⋮ de Chrome, puis touche « Ajouter à l'écran d'accueil ».", [["OK"]]);
};
// Une fois installé, toutes les musiques sont gardées pour jouer sans internet (pas sur la connexion mobile).
async function toutGarder() {
  const r = navigator.connection; if (r?.saveData || r?.type === "cellular") return;
  for (const k of [...Son.pistes, "paper", "slime"]) try { await (await fetch(`musique/${k}.m4a`)).arrayBuffer(); } catch { return; }
}
if ("serviceWorker" in navigator) {
  const ancien = navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (ancien && etat === "menu" && ecran === "menu") location.reload(); });   // nouvelle version : on la montre tout de suite
  navigator.serviceWorker.register("sw.js").then(r => { r.update().catch(() => {}); if (installe) navigator.serviceWorker.ready.then(() => setTimeout(toutGarder, 4000)); }).catch(() => {});
}

cv.addEventListener("contextrestored", oublierImages);
$("hibou").innerHTML = DESSINS[0][0].map((l, y) => [...l].map((v, x) => v === "1" ? `<rect x="${x}" y="${y}" width="1.03" height="1.03"/>` : "").join("")).join("");
addEventListener("resize", mesurer);
addEventListener("DOMContentLoaded", () => { reglagesSon(); mesurer(); accueil(); requestAnimationFrame(boucle); });
