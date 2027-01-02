// Brickzor web, les règles du jeu : campagne, Arcade, Sniper, boss et niveaux perso.
// Unités : points iPhone (largeur 402), y vers le bas. Aucun élément de page ici : voir jeu.js.
"use strict";
const W = 402, BARRE = 6, R = 8.5, RAQ_H = 15, RAQ_BAS = 110, RAQ_L = W * .28, MAX_BALLES = 45;
const CYAN = "#33faeb", ALIEN = "#73ff80", ENNEMI = "#ff596b", FURIE = "#ff1a14", FEU = "#ff8c1f", TEXTE = "#b8ccf2", CREME = "#fff2cc", VIE = "#ff5980", OR = "#ffd940";
const COULEURS = ["#ff408c", "#ff8c33", "#ffe04d", "#66ff80", "#33f2f2", "#4d99ff", "#b373ff", "#fafafa"];
const BONUS = {
  grand: { b: "P+", nom: "PADDLE + GRAND", c: "#59ff80" }, vie: { b: "♥\uFE0E", nom: "VIE +1", c: VIE },
  multi: { b: "×3", nom: "MULTI-BALLE", c: "#4db3ff" }, lente: { b: "S", nom: "BALLE LENTE", c: "#b873ff" },
  petit: { b: "P-", nom: "PADDLE RÉTRÉCI", c: ENNEMI, mal: true }, rapide: { b: "F", nom: "BALLE RAPIDE", c: ENNEMI, mal: true },
  feu: { b: "🔥", nom: "BALLE DE FEU 🔥", c: FEU } };
const TRESORS = { P: "grand", V: "vie", U: "multi", L: "lente" }, PIEGES = { R: "petit", F: "rapide" };

const NB_NIVEAUX = NIVEAUX.length;
const configNiveau = n => { const k = NIVEAUX[n - 1]; return {
  grille: k.grille, nom: k.nom, pv: k.pvAlien, tir: k.tir, patrouille: k.patrouille, vTir: k.vTir, vitesse: k.vitesse, gros: k.gros, boss: k.boss,
  aliens: 0, blindes: 0, hasard: 0, malus: 0 }; };   // campagne : aucun bonus au hasard, tout est placé dans la grille
const configArcade = v => { const w = v - 1; return {
  grille: ARCADE[w % ARCADE.length], pv: 3 + Math.floor(w / 6), tir: Math.max(.8, 1.6 - w * .04), patrouille: 55 + w * 3, vTir: 300 + w * 8,
  vitesse: Math.min(820, 600 + w * 14), gros: v >= 6, aliens: Math.min(5, Math.floor(w / 3)), blindes: Math.min(12, Math.max(0, v - 2)),
  hasard: .16, malus: Math.min(.35, w * .025),
  boss: v % 5 ? null : { pv: Math.min(24, 8 + Math.floor(v / 2)), cadence: Math.max(.7, 1.5 - v * .03), rage: v >= 10, slime: v >= 15 } }; };
const configPerso = p => { const s = borne(p.attackSpeed ?? 3, 1, 5), bs = borne(p.bossAttackSpeed ?? 3, 1, 5); return {
  grille: p.pattern, couleurs: p.colors, nom: p.name, pv: 3, tir: 1.7 - (s - 1) * .25, patrouille: 60, vTir: 320, vitesse: 640, gros: !!p.strongAttacks,
  aliens: 0, blindes: 0, hasard: .16, malus: 0,
  boss: p.hasBoss ? { pv: Math.max(1, p.bossHP ?? 8), cadence: 1.9 - (bs - 1) * .3, rage: !!p.bossRage, slime: !!p.bossSlime } : null }; };

// ---------- État ----------
let H = 870, haut = 76;
let etat = "menu";                  // menu, pret, joue, pause, fin
let mode = "campagne", niveau = 1, vague = 1, perso = null;
let cfg, score = 0, vies = 3, perdues = 0, combo = 0, t = 0;
let raq = { x: W / 2, l: RAQ_L, v: 0, dx: W / 2, rouge: 0, fin: 0 };
let balles = [], briques = [], aliens = [], tirs = [], capsules = [], effets = [], textes = [], banniere = null;
let allureB = 1, allureFin = 0, feuEnAttente = false, minuteurs = {}, dernierHasard = -99;
let boss = null, bossBattu = false, bave = null, dernierGros = -99, invuln = -99;
let snip = null, secousse = 0, pasX = 1, pasY = 1, titre = null, tempsArcade = 0;
let quandFini = () => {};           // jeu.js y branche les écrans de fin

const alea = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.floor(Math.random() * l.length)];
const melanger = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const vibre = ms => { if (Son.etat.effets) navigator.vibrate?.(ms); };
const raqY = () => H - RAQ_BAS;
const coupe = l => borne(l, RAQ_L * .55, RAQ_L * 1.7);
const signe = () => Math.random() < .5 ? -1 : 1;
const couleurCombo = m => m < 2 ? "#fff" : m === 2 ? CYAN : m === 3 ? "#8cff73" : m === 4 ? OR : m === 5 ? "#ff8c26" : "#ff4d73";
const couleurSerie = m => m <= 2 ? CYAN : m <= 4 ? "#8cff73" : m <= 7 ? OR : "#ff7326";

// ---------- Balles : chacune a SON feu, SA série et SA charge ----------
const nouvelleBalle = (x, y, vx = 0, vy = 0) => ({ x, y, vx, vy, chaine: 0, flamme: false, charge: false, arme: false, perce: false, chargeT: 0, feuFin: 0, calme: 0, dedans: new Set() });
const enFeu = b => b.feuFin > t;                       // le bonus 🔥 de la superbrique
const brulante = b => b.flamme || b.charge || b.perce || enFeu(b);
const vitesse = b => cfg.vitesse * allureB * (b.perce || b.charge ? 1.55 : b.flamme ? 1.12 : 1);

// ---------- Construction ----------
function commencer() {                                 // un niveau, ou le début d'une partie Arcade ou Sniper
  balles = []; briques = []; aliens = []; tirs = []; capsules = []; effets = []; textes = []; banniere = null;
  perdues = 0; combo = 0; boss = null; bossBattu = false; bave = null; secousse = 0; dernierGros = invuln = dernierHasard = -99; snip = null; tempsArcade = 0;
  if (mode === "sniper") {
    cfg = { ...configArcade(1), grille: [], boss: null };
    snip = { niveau: 1, points: 0, serie: 0, mieux: 0, rebonds: 0, cible: null, or: null };
    nouvelleCible();
  } else {
    cfg = mode === "arcade" ? configArcade(vague) : mode === "perso" ? configPerso(perso) : configNiveau(niveau);
    poserBriques();
  }
  recentrer(); servir(); etat = "pret";
  titre = mode === "arcade" ? { a: "ARCADE", b: "Tapote pour lancer" } : mode === "sniper" ? { a: "SNIPER", b: "Touche la cible en un minimum de rebonds" }
    : { a: mode === "perso" ? cfg.nom : niveau === NB_NIVEAUX ? "BOSS FINAL" : `NIVEAU ${niveau}`, n: mode === "campagne" && niveau < NB_NIVEAUX ? cfg.nom : "", b: "Tapote pour lancer" };
}
function poserBriques(apparait = 0) {
  const f = cfg.grille, rangs = f.length, cols = Math.max(0, ...f.map(l => l.length));
  if (!rangs || !cols) return;
  const l = (W - 32 - 7 * (cols - 1)) / cols, h = Math.min(24, (raqY() - 105 - haut - 22 - 7 * (rangs - 1)) / rangs);
  pasX = l + 7; pasY = h + 7;
  const normales = [];
  f.forEach((ligne, r) => [...ligne].forEach((ch, i) => {
    if (ch === "." || ch === " ") return;
    const d = cfg.couleurs?.[r]?.[i], teintee = COULEURS[(ch >= "1" && ch <= "8" ? ch : d) - 1];
    const teinte = 330 - (rangs > 1 ? r / (rangs - 1) : 0) * 130;
    const k = { x: 16 + l / 2 + i * pasX, y: haut + 22 + h / 2 + r * pasY, l, h, r, type: "normale", pv: 1, apparait, c: teintee || `hsl(${teinte} 100% 59%)`, bord: teintee ? "#ffffff88" : `hsl(${teinte} 100% 75%)` };
    if (ch === "O") enBlindee(k, teintee);
    else if (ch === "M") { k.type = "metal"; k.c = teintee || "#666e80"; k.bord = "#d1d1d1"; }
    else if (ch === "@") enAlien(k, teintee);
    else if (ch === "B" || TRESORS[ch]) { k.type = "tresor"; k.don = TRESORS[ch] || null; k.c = teintee || OR; k.bord = "#fff"; }
    else if (PIEGES[ch]) { k.type = "piege"; k.don = PIEGES[ch]; k.c = "#8f1a2e"; k.bord = "#ff8090"; }
    else if (ch === "X" || teintee) normales.push(k);
    else return;
    briques.push(k);
  }));
  if (cfg.aliens) {                                    // Arcade : au hasard dans les deux rangées du bas
    const bas = Math.max(...normales.map(k => k.r)); let l = normales.filter(k => k.r >= bas - 1);
    if (l.length < cfg.aliens) l = [...normales];
    melanger(l).slice(0, cfg.aliens).forEach(k => enAlien(k));
  }
  melanger(normales.filter(k => k.type === "normale")).slice(0, cfg.blindes).forEach(k => enBlindee(k));
}
const enAlien = (k, c) => { k.type = "alien"; k.c = c || "#4dcc66"; k.bord = "#8bea9c"; };
const enBlindee = (k, c) => { k.type = "blindee"; k.pv = 2; k.c = c || "#9e9e9e"; k.bord = "#d9d9d9"; };
function recentrer() { raq = { x: W / 2, l: RAQ_L, v: 0, dx: W / 2, rouge: 0, fin: 0 }; minuteurs = {}; allureB = 1; allureFin = 0; feuEnAttente = false; }
function servir() { balles = [nouvelleBalle(raq.x, raqY() - 26)]; }
function lancer() {
  if (etat !== "pret") return;
  etat = "joue"; titre = null; Son.jouer("lance");
  const a = alea(.35, .65) * Math.PI;
  for (const b of balles) { const v = vitesse(b); b.vx = Math.cos(a) * v; b.vy = -Math.sin(a) * v; }
}
function minuteur(id, type, d) { minuteurs[id] = { b: BONUS[type].b, c: BONUS[type].c, t0: t, d }; }
function decaler(d) {                                  // l'entrée du boss ne mange pas le temps des bonus
  for (const k in minuteurs) minuteurs[k].t0 += d;
  if (raq.fin) raq.fin += d; if (allureFin) allureFin += d;
  for (const b of balles) { b.chargeT += d; if (b.feuFin) b.feuFin += d; }
}

// ---------- Simulation ----------
function avancer(dt) {
  t += dt;
  if (boss?.humeur === "entree") { entreeBoss(); return; }              // tout est figé pendant son arrivée
  if (mode === "arcade") { const avant = Math.floor(tempsArcade / 20); tempsArcade += dt; if (Math.floor(tempsArcade / 20) !== avant && !boss) Son.tempo(tempoArcade()); }
  if (raq.fin && t >= raq.fin) { raq.l = RAQ_L; raq.fin = 0; delete minuteurs.raq; bornerRaq(); }
  if (allureFin && t >= allureFin) { allureB = 1; allureFin = 0; delete minuteurs.balle; }
  for (let i = balles.length - 1; i >= 0 && etat === "joue"; i--) bougerBalle(balles[i], dt);
  if (etat !== "joue") return;
  if (balles.some(b => b.y >= H + 20)) balles = balles.filter(b => b.y < H + 20);
  if (!balles.length) { perdreVie(); return; }
  for (const a of [...aliens]) bougerAlien(a, dt);
  if (boss) bougerBoss(dt);
  if (snip) bougerCibles(dt);
  for (const s of tirs) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (!toucheRaq(s.x, s.y, s.r)) continue;
    s.mort = true;
    if (!s.gros) { changerRaq(raq.l * .8, 7, "petit"); Son.jouer("malus"); vibre(40); }
    else if (t - invuln >= 1.5) {
      invuln = t; vies--; perdues++; raq.rouge = t + .12; vibre(70); secousse = 8;
      if (vies <= 0) { partiePerdue(); return; }
      Son.jouer("perdu"); texte("-1 VIE !", raq.x, raqY() - 42, ENNEMI, 18);
    }
  }
  if (tirs.length) tirs = tirs.filter(s => !s.mort && s.y < H + 20 && s.x > -20 && s.x < W + 20);
  for (const k of capsules) { k.y += 170 * dt; if (Math.abs(k.x - raq.x) < raq.l / 2 + 21 && Math.abs(k.y - raqY()) < RAQ_H / 2 + 10) { k.mort = true; attraper(k.type); } }
  if (capsules.length) capsules = capsules.filter(k => !k.mort && k.y < H + 30);
  verifierFin();
}
const tempoArcade = () => Math.min(1.14, .94 + Math.floor(tempsArcade / 20) * .025);
function verifierFin() {
  if (etat !== "joue" || snip || aliens.length || briques.some(k => k.type !== "metal")) return;
  if (cfg.boss && !bossBattu) { if (!boss) appelerBoss(); return; }
  if (boss) return;                                    // il explose encore
  if (mode === "arcade") vagueSuivante(); else gagner();
}
function toucheRaq(x, y, r) {
  const dx = Math.max(0, Math.abs(x - raq.x) - raq.l / 2), dy = Math.max(0, Math.abs(y - raqY()) - RAQ_H / 2);
  return dx * dx + dy * dy < r * r;
}
function bougerBalle(b, dt) {
  if (b.charge && !b.perce && t - b.chargeT > 10) { b.charge = b.arme = false; texte("⚡ CHARGE PERDUE", b.x, b.y, TEXTE); }
  // Vitesse constante, et jamais trop à plat.
  const v = vitesse(b), m = Math.hypot(b.vx, b.vy) || 1;
  let vx = b.vx / m * v, vy = b.vy / m * v;
  if (Math.abs(vy) < v * .22) { vy = (vy > 0 ? 1 : -1) * v * .22; vx = (vx >= 0 ? 1 : -1) * Math.sqrt(v * v - vy * vy); }
  b.vx = vx; b.vy = vy; b.x += vx * dt; b.y += vy * dt; b.calme += dt;

  if (b.x < BARRE + R) { b.x = BARRE + R; if (b.vx < 0) { b.vx = -b.vx; mur(b); } }
  if (b.x > W - BARRE - R) { b.x = W - BARRE - R; if (b.vx > 0) { b.vx = -b.vx; mur(b); } }
  if (b.y < haut + R) { b.y = haut + R; if (b.vy < 0) { b.vy = -b.vy; if (b.perce) finPerce(b); else mur(b); } }
  if (b.y > raqY() - 40 && toucheRaq(b.x, b.y, R)) rebondRaq(b);

  // Briques : la plus proche d'abord ; une balle perforante les traverse toutes.
  let pres = null, px = 0, py = 0, dMin = R * R, traversees = null;
  for (const k of briques) {
    if (Math.abs(b.y - k.y) > k.h / 2 + R || Math.abs(b.x - k.x) > k.l / 2 + R || k.apparait > t) continue;
    const x = borne(b.x, k.x - k.l / 2, k.x + k.l / 2), y = borne(b.y, k.y - k.h / 2, k.y + k.h / 2), d = (b.x - x) ** 2 + (b.y - y) ** 2;
    if (d >= R * R) continue;
    if (b.perce) (traversees ??= []).push(k); else if (d < dMin) { dMin = d; pres = k; px = x; py = y; }
  }
  if (traversees) for (const k of traversees) toucherBrique(k, b);
  if (pres) {
    const k = pres; let nx = b.x - px, ny = b.y - py, d = Math.hypot(nx, ny), sortie = R - d;
    if (d < 1e-6) {                                    // centre déjà dans la brique : sortir au plus court
      const ex = k.l / 2 - Math.abs(b.x - k.x), ey = k.h / 2 - Math.abs(b.y - k.y);
      if (ex < ey) { nx = b.x < k.x ? -1 : 1; ny = 0; sortie = ex + R; } else { nx = 0; ny = b.y < k.y ? -1 : 1; sortie = ey + R; }
      d = 1;
    }
    if (b.arme && !b.perce) debutPerce(b); else rebondir(b, nx / d, ny / d, sortie);
    toucherBrique(k, b);
  }
  if (snip) { for (const k of [snip.cible, snip.or]) if (k && contreRond(b, k, k.r)) toucherCible(k); return; }
  for (const a of [...aliens]) if (!(a.naissance > 0) && contreRond(b, a, 20)) toucherAlien(a, b);
  if (boss && (boss.humeur === "calme" || boss.humeur === "rage" || boss.humeur === "colere") && contreRond(b, boss, 64)) toucherBoss(b);
  b.x = borne(b.x, BARRE + R, W - BARRE - R); b.y = Math.max(b.y, haut + R);   // un ennemi collé au bord ne pousse pas la balle dehors
}
// Un ennemi rond : vrai si la balle vient de le toucher.
function contreRond(b, a, r) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
  if (d >= R + r) { if (b.dedans.size) b.dedans.delete(a); return false; }
  if (b.dedans.has(a)) return false;
  b.calme = 0;
  if (b.arme && !b.perce) debutPerce(b);
  if (b.perce) b.dedans.add(a); else rebondir(b, dx / d, dy / d, R + r - d);
  return true;
}
// Une balle qui tourne en rond depuis longtemps dévie un peu : elle ne reste jamais coincée.
function mur(b) { Son.jouer("rebond"); devier(b); }
function devier(b) { if (b.calme > 6) { const a = Math.atan2(b.vy, b.vx) + alea(-.3, .3), v = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * v; b.vy = Math.sin(a) * v; } }
function rebondir(b, nx, ny, sortie) {
  b.x += nx * sortie; b.y += ny * sortie;
  const p = b.vx * nx + b.vy * ny;
  if (p < 0) { b.vx -= 2 * p * nx; b.vy -= 2 * p * ny; }
}
function rebondRaq(b) {
  if (b.y > raqY()) { b.vx = (b.x < raq.x ? -1 : 1) * Math.max(60, Math.abs(b.vx)); return; }   // rattrapée trop bas
  if (b.vy <= 0) return;
  const v = vitesse(b), ecart = borne((b.x - raq.x) / (raq.l / 2), -1, 1), mx = Math.sin(Math.PI / 3) * v;
  let dx = Math.sin(ecart * Math.PI / 3) * v * .75 + b.vx * .25;
  dx = borne(dx + borne(raq.v * .22, -v * .45, v * .45), -mx, mx);
  b.vx = dx; b.vy = -Math.sqrt(v * v - dx * dx); b.y = raqY() - RAQ_H / 2 - R; b.calme = 0;
  Son.jouer("raquette");
  if (snip) { snip.points++; snip.rebonds++; return; }
  if (feuEnAttente) { feuEnAttente = false; enflammer(b); }
  if (b.charge && !b.perce && !b.arme) { b.arme = true; texte("⚡ ARMÉE : VISE UNE BRIQUE", raq.x, raqY() - 42, CREME); }
  b.chaine = 0;
}

function marquer(x, y, base = 10, discret) {
  combo++; const p = base * Math.max(1, combo); score += p;
  if (combo % 10 === 0) Son.jouer("palier");
  if (combo > 1 && !discret) texte(`+${p}  ×${combo}`, x, y, couleurCombo(combo));
}
// par : undefined = la balle b elle-même, "flamme" = propagation, "feu" = souffle de la balle de feu
function toucherBrique(k, b, par) {
  if (k.mort) return;
  const force = b.perce || enFeu(b);
  if (k.type === "metal") {
    if (par || !(force || b.flamme)) { if (!par) { Son.jouer("metal"); devier(b); } return; }
    eclats(k.x, k.y, FEU);                             // le feu fait fondre le métal
  } else b.calme = 0;
  if (k.type === "alien") { reveiller(k); return; }
  if (k.pv > 1 && !b.perce && par !== "feu") { k.pv--; k.fele = true; k.c = "#575757"; k.choc = t; Son.jouer("blinde"); vibre(12); return; }
  k.mort = true; briques.splice(briques.indexOf(k), 1);
  effets.push({ g: "brique", x: k.x, y: k.y, l: k.l, h: k.h, c: k.c, t0: t, d: .12 });
  marquer(k.x, k.y, k.type === "boss" ? 15 : 10, par === "feu"); eclats(k.x, k.y, k.c); vibre(8);
  Son.jouer(k.super ? "superBrique" : k.type === "tresor" ? "tresor" : k.type === "blindee" || k.type === "metal" ? "casse" : "brique");
  if (k.super) capsules.push({ x: k.x, y: k.y, type: "feu" });
  else if (k.don) capsules.push({ x: k.x, y: k.y, type: k.don });
  else if (k.type === "tresor") capsules.push({ x: k.x, y: k.y, type: choix(["multi", "multi", "grand", "lente", "vie"]) });
  else if (cfg.hasard && k.type !== "boss" && k.type !== "metal" && t - dernierHasard > 7 && Math.random() < cfg.hasard) {
    dernierHasard = t;                                 // jamais deux bonus au hasard à moins de 7 secondes
    capsules.push({ x: k.x, y: k.y, type: Math.random() < cfg.malus ? choix(["petit", "rapide"]) : choix(["grand", "vie", "multi", "lente"]) });
  }
  if (enFeu(b) && !par) { souffle(k.x, k.y, b); return; }
  if (par || b.perce || k.type === "boss") return;
  b.chaine++;
  if (b.flamme) { b.flamme = false; propager(k.x, k.y, b); }
  else if (b.chaine === 3) { b.flamme = true; Son.jouer("feu"); eclats(k.x, k.y, FEU); }
  if (!b.charge && b.chaine >= 6) {
    b.charge = true; b.chargeT = t; secousse = 6; Son.jouer("charge"); vibre(30); anneau(k.x, k.y, CREME, 80, .4);
    banniere = { a: "⚡ PERFORANT PRÊT", b: "Rattrape cette balle, puis vise une brique", t0: t };
  }
}
function propager(x, y, b) {
  anneau(x, y, FEU, 44, .22);
  for (const k of briques.filter(k => { const nx = Math.abs(k.x - x) / pasX, ny = Math.abs(k.y - y) / pasY; return !(k.apparait > t) && ((nx < .5 && ny < 1.5) || (ny < .5 && nx < 1.5)); })) toucherBrique(k, b, "flamme");
}
function souffle(x, y, b) {
  anneau(x, y, FEU, 76, .28); Son.jouer("boum"); vibre(25);
  const px = Math.max(pasX, 46), py = Math.max(pasY, 27);
  for (const k of briques.filter(k => !(k.apparait > t) && Math.abs(k.x - x) / px < 1.5 && Math.abs(k.y - y) / py < 1.5)) toucherBrique(k, b, "feu");
}
function enflammer(b) { b.feuFin = t + 10; minuteur("feu", "feu", 10); Son.jouer("feu"); }
function debutPerce(b) {
  b.arme = false; b.perce = true;
  const v = vitesse(b); b.vx = borne(b.vx, -v / 2, v / 2); b.vy = -Math.sqrt(v * v - b.vx * b.vx);
  Son.jouer("laser"); secousse = 10;
}
function finPerce(b) {
  b.perce = b.charge = b.arme = false; b.chaine = 0; b.dedans.clear();
  Son.jouer("boum"); secousse = 12; eclats(b.x, b.y, FEU); anneau(b.x, b.y, FEU, 98, .4); vibre(35);
}

// ---------- Aliens ----------
function reveiller(k) {
  k.mort = true; briques.splice(briques.indexOf(k), 1); vibre(30);
  effets.push({ g: "brique", x: k.x, y: k.y, l: k.l, h: k.h, c: k.c, t0: t, d: .2 });
  aliens.push({ x: k.x, y: k.y, base: k.y - 26, pv: cfg.pv, dessin: Math.floor(Math.random() * 3), v: cfg.patrouille * signe(), age: 0, naissance: .4, tir: 0, feu: 0, brule: 0, blanc: 0 });
}
function bougerAlien(a, dt) {
  if (a.naissance > 0) { a.naissance = Math.max(0, a.naissance - dt); a.y = a.base + 26 * (a.naissance / .4); return; }
  a.age += dt;
  if (a.feu > 0) {
    a.feu -= dt; a.brule += dt;
    if (a.brule >= 1) { a.brule--; a.pv--; eclats(a.x, a.y, FEU); Son.jouer("gresille"); if (a.pv <= 0) { tuer(a); return; } }
    if (Math.random() < dt * 22) effets.push({ g: "braise", x: a.x + alea(-14, 14), y: a.y - alea(0, 12), vx: alea(-16, 16), vy: -alea(52, 88), r: alea(2, 4), c: "#ffb340", t0: t, d: .5 });
    if (Math.random() < dt * 2.5) a.v = -a.v;
  }
  a.x += a.v * dt * (a.feu > 0 ? 2.3 : 1);
  if (a.x < 32) { a.x = 32; a.v = Math.abs(a.v); }
  if (a.x > W - 32) { a.x = W - 32; a.v = -Math.abs(a.v); }
  a.y = a.base - (a.feu > 0 ? Math.sin(a.age * 6) * 9 : Math.sin(a.age * 1.5) * 12);
  if (a.feu > 0) return;                               // trop paniqué pour tirer
  a.tir += dt;
  if (a.tir >= cfg.tir) { a.tir = 0; tirer(a.x, a.y, cfg.gros && Math.random() < .25); }
}
function tirer(x, y, gros) {
  if (gros) { if (t - dernierGros < 4) gros = false; else dernierGros = t; }      // au plus un gros tir toutes les 4 secondes
  const dx = raq.x - x, dy = raqY() - y, d = Math.hypot(dx, dy) || 1, v = cfg.vTir * (gros ? .82 : 1);
  tirs.push({ x, y, vx: dx / d * v, vy: dy / d * v, r: gros ? 10 : 4, gros }); Son.jouer("tir");
}
function toucherAlien(a, b) {
  a.pv--; a.blanc = t + .08; eclats(a.x, a.y, a.feu > 0 ? FEU : ALIEN); vibre(20);
  Son.jouer(a.pv <= 0 ? "alienMort" : "touche");
  if (a.pv <= 0) { tuer(a); return; }
  if (brulante(b)) { b.flamme = false; if (a.feu <= 0) { a.brule = 0; Son.jouer("feu"); texte("EN FEU !", a.x, a.y, FEU); } a.feu = 3; }
}
function tuer(a) {
  aliens = aliens.filter(z => z !== a);
  const p = 100 * Math.max(1, combo); score += p;
  if (combo > 1) texte(`+${p}`, a.x, a.y, couleurCombo(combo));
  eclats(a.x, a.y, ALIEN); eclats(a.x, a.y, "#fff");
}

// ---------- Boss ----------
const ENTREE = 1.6, POSE = 4.42;
function appelerBoss() {
  boss = { ...cfg.boss, max: cfg.boss.pv, x: W / 2, y: -160, base: haut + 94, vx: 95, age: 0, humeur: "entree", t0: t, sirene: false, tirT: -.6, briqueT: 1, touche: -9, blanc: 0, gonfle: 0, superFaite: false, baves: 2, baveT: 0 };
  Son.musique("boss"); tirs = [];
  for (const k of briques) effets.push({ g: "brique", x: k.x, y: k.y, l: k.l, h: k.h, c: k.c, t0: t, d: .5 });
  briques = [];                                        // le métal restant ne gêne pas le combat
}
function entreeBoss() {
  const q = t - boss.t0;
  if (!boss.sirene && q >= ENTREE) { boss.sirene = true; Son.jouer("alarme"); vibre(60); }
  const d = q - ENTREE - 1.7;
  boss.y = d < 0 ? -160 : d < .9 ? -160 + (boss.base - 26 + 160) * (.5 - .5 * Math.cos(Math.PI * d / .9)) : boss.base - 26 + 26 * Math.min(1, (d - .9) / .22);
  if (q < POSE) return;
  boss.y = boss.base; boss.humeur = "calme"; secousse = 14; vibre(80); Son.jouer("boum"); if (boss.rage) Son.preparer("bossrage");
  anneau(boss.x, boss.y, ENNEMI, 210, .55); anneau(boss.x, boss.y, ENNEMI, 126, .7); eclats(boss.x, boss.y, "#fff");
  decaler(POSE);
}
const couleurBoss = () => boss.humeur === "rage" || (boss.humeur === "colere" && t - boss.t0 > .45) ? FURIE : ENNEMI;
function bougerBoss(dt) {
  if (boss.humeur === "mort") {
    const q = t - boss.t0;
    if (q < 1.55 && q > boss.boums * .11) { boss.boums++; eclats(boss.x + alea(-55, 55), boss.y + alea(-55, 55), choix([ENNEMI, "#fff", OR])); vibre(15); }
    if (q >= 2.4) { const s = boss.superFaite; boss = null; reprendreMusique(); if (!s) superBrique(); }
    return;
  }
  if (boss.humeur === "colere") { if (t - boss.t0 >= 1.9) dechainer(); return; }
  const rage = boss.humeur === "rage"; boss.age += dt;
  boss.x += boss.vx * (rage ? 1.5 : 1) * dt;
  if (boss.x < BARRE + 78) { boss.x = BARRE + 78; boss.vx = Math.abs(boss.vx); }
  if (boss.x > W - BARRE - 78) { boss.x = W - BARRE - 78; boss.vx = -Math.abs(boss.vx); }
  boss.y = boss.base - Math.sin(boss.age * 1.2) * 10;
  boss.tirT += dt;
  if (boss.tirT >= (rage ? Math.max(.6, boss.cadence * .75) : boss.cadence)) { boss.tirT = 0; tirer(boss.x, boss.y, Math.random() < .35); }
  if (rage && boss.slime) {
    boss.baveT += dt;
    if (boss.baves > 0 && boss.baveT >= 15) { boss.baveT = 0; boss.baves--; boss.gonfle = t; }
    if (boss.gonfle && t - boss.gonfle >= .5) { boss.gonfle = 0; bave = nouvelleBave(boss.x, boss.y); Son.jouer("slime"); vibre(60); }
  }
  boss.briqueT += dt;
  if (boss.briqueT >= (rage ? .9 : 1.4)) { boss.briqueT = 0; briqueBoss(); }
}
// Ses briques arrivent une par une, bien écartées, et jamais sur une balle.
function briqueBoss() {
  const rage = boss.humeur === "rage", siennes = briques.filter(k => k.type === "boss"), dist = rage ? 80 : 105;
  if (siennes.length >= (rage ? 16 : 10)) return;
  for (let i = 0; i < 25; i++) {
    const x = alea(40, W - 40), y = alea(haut + 190, raqY() - 150);
    if (siennes.some(k => Math.hypot(k.x - x, k.y - y) < dist) || balles.some(b => Math.hypot(b.x - x, b.y - y) < 55)) continue;
    const q = choix(COULEURS); briques.push({ x, y, l: 46, h: 20, type: "boss", pv: 1, c: q, bord: "#ffffff88", ne: t }); return;
  }
}
function superBrique() {
  if (boss) boss.superFaite = true;
  const x = W / 2, y = (haut + raqY()) / 2 - 10;
  briques = briques.filter(k => !(Math.abs(k.x - x) < 78 && Math.abs(k.y - y) < 40));
  briques.push({ x, y, l: 78, h: 32, type: "boss", super: true, pv: 1, c: OR, bord: "#fff", ne: t });
  texte("CASSE LA SUPERBRIQUE !", raq.x, raqY() - 42, OR, 18);
}
function toucherBoss(b) {
  if (boss.humeur === "colere") return;                // il rassemble ses forces : rien ne le blesse
  const rage = boss.humeur === "rage";
  if (t - boss.touche < (rage ? .8 : .25)) return;
  boss.touche = t; boss.blanc = t + .07; boss.pv -= rage ? 1 : enFeu(b) ? 2 : 1;
  eclats(boss.x, boss.y, ENNEMI); vibre(25); Son.jouer(boss.pv <= 0 ? "bossMort" : "bossTouche");
  if (boss.pv <= 0) { battreBoss(); return; }
  if (!boss.superFaite && boss.pv <= boss.max / 2) superBrique();
  if (boss.rage && !rage && boss.max >= 3 && boss.pv <= (boss.max + 2) / 3) { boss.humeur = "colere"; boss.t0 = t; Son.musique("bossrage"); Son.jouer("bossRage"); }
}
function dechainer() {
  boss.humeur = "rage"; boss.t0 = t; boss.tirT = 0; boss.briqueT = 0; boss.baveT = 12.5; secousse = 14; vibre(90); Son.jouer("bossCri");
  texte("LE BOSS EST FURIEUX !", raq.x, raqY() - 42, FURIE, 18);
  eclats(boss.x, boss.y, FURIE); eclats(boss.x, boss.y, "#fff"); anneau(boss.x, boss.y, FURIE, 320, .5);
  for (let i = 0; i < 6; i++) briqueBoss();
}
function battreBoss() {
  bossBattu = true; boss.humeur = "mort"; boss.t0 = t; boss.boums = 0; bave = null;
  const p = 500 * Math.max(1, combo); score += p; texte(combo > 1 ? `+${p}  ×${combo}` : `+${p}`, boss.x, boss.y, OR, 20); vibre(120);
}
function reprendreMusique() {
  if (mode === "arcade") { Son.musique("arcade", true); Son.tempo(tempoArcade()); } else Son.musique(musiqueDuNiveau());
}
const musiqueDuNiveau = () => mode === "arcade" || mode === "sniper" ? mode : mode === "perso" ? "menu" : "niveau" + Math.min(15, niveau);

// La morve du boss : une grosse flaque vole au milieu de l'écran, colle une seconde, puis coule.
function nouvelleBave(x, y) {
  const L = W * .43, suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  return { x, y, t0: t, graine: alea(0, 6.28), L, h: H * .19, cx: W / 2, cy: H * .54,
    pend: suite(5, i => ({ x: ((i + alea(.25, .75)) / 5 * 1.6 - .8) * L, l: alea(8, 15), h: alea(35, 95) })),
    colle: suite(5, i => ({ x: ((i + alea(.25, .75)) / 5 * 1.6 - .8) * L, l: alea(9, 18), h: alea(.12, .28) })),
    bulles: suite(12, () => ({ r: alea(4, 15), x: alea(-.75, .75) * L, n: alea(.15, .85) })),
    gouttes: suite(12, i => { const a = (i + alea(0, .8)) / 12 * 6.283, p = alea(1.02, 1.2); return { x: W / 2 + Math.cos(a) * L * Math.min(p, 1.08), y: H * .54 + Math.sin(a) * H * .19 * p, r: alea(5, 11), q: alea(24, 64), a: alea(.05, .4), d: alea(.7, 1.1) }; }) };
}

// ---------- Sniper ----------
function nouvelleCible() {
  const n = snip.niveau, r = Math.max(16, 46 - (n - 1) * 2.4), blindee = n >= 6 && Math.random() < 1 / 3;
  const ymin = haut + r + 10, ymax = Math.max(ymin + 20, raqY() - 210 - (n - 1) * 12), m = BARRE + r + 12;
  snip.cible = { x: alea(m, W - m), y: alea(ymin, ymax), r, pv: blindee ? 2 : 1, c: blindee ? "#6bb3ff" : "#ff426b", ne: t, ymin, ymax,
    vx: n >= 4 ? Math.min(230, 55 + (n - 4) * 14) * signe() : 0, vy: n >= 7 ? Math.min(120, 40 + (n - 7) * 10) * signe() : 0 };
  snip.or = null; snip.rebonds = 0;
  if (n >= 4 && Math.random() < 1 / 3) {
    let x, y, i = 0; do { x = alea(33, W - 33); y = alea(haut + 25, raqY() - 200); } while (Math.hypot(x - snip.cible.x, y - snip.cible.y) < r + 45 && ++i < 30);
    snip.or = { x, y, r: 15, pv: 1, c: OR, ne: t, vx: 120 * signe(), vy: 0 };
  }
}
function bougerCibles(dt) {
  for (const k of [snip.cible, snip.or]) if (k) {
    const g = BARRE + k.r + 6; k.x += k.vx * dt; k.y += k.vy * dt;
    if (k.x < g) { k.x = g; k.vx = Math.abs(k.vx); } if (k.x > W - g) { k.x = W - g; k.vx = -Math.abs(k.vx); }
    if (k.vy && k.y < k.ymin) { k.y = k.ymin; k.vy = Math.abs(k.vy); } if (k.vy && k.y > k.ymax) { k.y = k.ymax; k.vy = -Math.abs(k.vy); }
  }
}
function toucherCible(k) {
  if (k === snip.or) { snip.or = null; snip.points = Math.max(0, snip.points - 3); eclats(k.x, k.y, OR); Son.jouer("piece"); vibre(20); texte("−3 PTS", k.x, k.y, OR); return; }
  if (k.pv > 1) { k.pv--; k.c = "#ff8c33"; Son.jouer("blinde"); secousse = 4; vibre(15); return; }
  const n = snip.rebonds;
  if (n <= 1) snip.serie++; else snip.serie = 0;
  snip.mieux = Math.max(snip.mieux, snip.serie); snip.niveau++;
  eclats(k.x, k.y, k.c); anneau(k.x, k.y, OR, 96, .45); effets.push({ g: "papier", x: k.x, y: k.y, r: k.r, c: k.c, t0: t, d: 1.1, a: alea(-.35, .35) });
  Son.jouer("paper"); Son.jouer("cible", snip.serie); vibre(40); secousse = Math.min(15, 7 + snip.serie * 1.6);
  banniere = { g: true, t0: t, a: `NIVEAU ${snip.niveau}`, b: n + (n > 1 ? " rebonds" : " rebond"), bravo: n <= 1 ? ["DANS LE MILLE !", OR] : n <= 3 ? ["EXCELLENT", "#8cff73"] : n <= 6 ? ["BIEN", CYAN] : null, serie: snip.serie };
  nouvelleCible();
}

// ---------- Bonus ----------
function changerRaq(l, duree, type) { raq.l = coupe(l); raq.fin = t + duree; if (type === "petit") raq.rouge = t + .12; minuteur("raq", type, duree); bornerRaq(); }
function changerAllure(m, type) { allureB = m; allureFin = t + 8; minuteur("balle", type, 8); }
function attraper(type) {
  const k = BONUS[type]; texte(k.nom, raq.x, raqY() - 42, k.c, 18); vibre(15);
  Son.jouer(k.mal ? "malus" : type === "vie" ? "vie" : "bonus");
  if (type === "grand") changerRaq(raq.l * 1.4, 10, type);
  if (type === "petit") changerRaq(raq.l * .7, 8, type);
  if (type === "vie") vies = Math.min(6, vies + 1);
  if (type === "lente") changerAllure(.6, type);
  if (type === "rapide") changerAllure(1.4, type);
  // Le feu va à UNE balle : la seule en jeu, sinon la prochaine qui touche la raquette.
  if (type === "feu") { if (balles.length === 1) enflammer(balles[0]); else feuEnAttente = true; }
  // Les deux nouvelles balles sont neuves : ni feu, ni charge.
  if (type === "multi") for (const b of [...balles]) for (const d of [.4, -.4]) {
    if (balles.length >= MAX_BALLES) return;
    const a = Math.atan2(b.vy, b.vx) + d; balles.push(nouvelleBalle(b.x, b.y, Math.cos(a) * 100, Math.sin(a) * 100));
  }
}
function bornerRaq() { const m = BARRE + raq.l / 2 + 2; raq.x = borne(raq.x, m, W - m); }

// ---------- Fins ----------
function perdreVie() {
  vies--; perdues++; combo = 0; tirs = []; capsules = []; vibre(60); if (snip) snip.serie = 0;
  if (vies <= 0) { partiePerdue(); return; }
  Son.jouer("perdu"); recentrer(); servir(); etat = "pret"; banniere = null;
  titre = { a: "BALLE PERDUE", b: "Tapote pour relancer" };
}
function partiePerdue() { etat = "fin"; Son.jouer("gameOver"); quandFini(false, 0, 0); }
function gagner() {
  const bonus = combo > 1 ? combo * 50 : 0; score += bonus; etat = "fin"; Son.jouer("gagne");
  quandFini(true, bonus, Math.max(0, 3 - perdues));
}
function vagueSuivante() {
  vague++; score += 100 * Math.max(1, combo); bossBattu = false; cfg = configArcade(vague);
  tirs = []; capsules = []; briques = []; poserBriques(t + .7); Son.jouer("vague");
  banniere = { a: `VAGUE ${vague}`, b: cfg.boss ? "BOSS À LA FIN !" : "", t0: t, c: cfg.boss ? ENNEMI : CYAN };
}

// ---------- Effets ----------
function eclats(x, y, k) { for (let i = 0; i < 8; i++) { const a = alea(0, 2 * Math.PI), v = alea(57, 157); effets.push({ g: "braise", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5, c: k, t0: t, d: .35 }); } }
function anneau(x, y, k, r, d) { effets.push({ g: "anneau", x, y, c: k, r, t0: t, d }); }
function texte(s, x, y, k, taille = 16) { if (textes.length > 14) textes.shift(); textes.push({ s, x, y, c: k, taille, t0: t, d: taille > 16 ? .9 : .55 }); }
