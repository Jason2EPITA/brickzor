// Brickzor web : les trois premiers niveaux, avec les règles et les vitesses du jeu iPhone.
// Unités : points iPhone (largeur 402), y vers le bas.
"use strict";
const $ = id => document.getElementById(id);
const W = 402, BARRE = 6, R = 8.5, RAQ_H = 15, RAQ_BAS = 110, RAQ_L = W * .28;
const CYAN = "#33faeb", ALIEN = "#73ff80", ENNEMI = "#ff596b", FEU = "#ff8c1f", TEXTE = "#b8ccf2", CREME = "#fff2cc", VIE = "#ff5980";
const POLICE = '"Avenir Next Condensed","sans-serif-condensed","Roboto Condensed","Arial Narrow",sans-serif';
const FORMES = [
  ["XXXXXXX", "XXXXXXX", "XXXXXXX"],
  ["...X...", "..XXX..", ".XXXXX.", "XXXXXXX"],
  ["...X...", "..XXX..", ".XXXXX.", "XXXXXXX", ".XXXXX.", "..XXX.."]];
const BONUS = {
  grand: { b: "P+", nom: "PADDLE + GRAND", c: "#59ff80" }, vie: { b: "♥", nom: "VIE +1", c: VIE },
  multi: { b: "×3", nom: "MULTI-BALLE", c: "#4db3ff" }, petit: { b: "P-", nom: "PADDLE RÉTRÉCI", c: ENNEMI, mal: true } };
const DESSINS = [
  [["11000000011", "11111111111", "10001110001", "10101110101", "10001110001", "11111011111", "01111111110", "00110001100"], "01100000110"],
  [["00000100000", "00011111000", "00111111100", "01100000110", "01111111110", "01111111110", "01010001010", "11000000011"], "01100000110"],
  [["00111111100", "01111111110", "11110001111", "11110101111", "11110001111", "01111111110", "10101010101", "10001010001"], "10101010101"]];

const reglages = n => { const i = n - 1; return {
  forme: FORMES[i], pv: 3, tir: 1.7 - i * .08, patrouille: 52 + i * 6, vTir: 300 + i * 10, vitesse: 600 + i * 12,
  blindes: n >= 3 ? (n - 2) * 2 : 0, chance: .1 + i * .02, partMalus: n < 3 ? 0 : (n - 2) * .06,
  bonus: ["grand", "vie", "multi"].slice(0, n), malus: n >= 3 ? ["petit"] : [] }; };

// ---------- État ----------
const cv = $("jeu"), c = cv.getContext("2d");
let H = 870, haut = 76, ech = 1;
let etat = "menu";                  // menu, pret, joue, pause, fin
let avantPause = "pret", niveau = 1, cfg, score = 0, vies = 3, perdues = 0, combo = 0, chaine = 0, t = 0;
let raq = { x: W / 2, l: RAQ_L, v: 0, dx: W / 2, rouge: 0, fin: 0 };
let balles = [], briques = [], aliens = [], tirs = [], capsules = [], effets = [], textes = [], banniere = null;
let flamme = false, charge = false, arme = false, perce = false, chargeT = 0, secousse = 0, pasX = 1, pasY = 1, titre = null, minuteur = null;

const alea = (a, b) => a + Math.random() * (b - a), choix = l => l[Math.floor(Math.random() * l.length)];
const melanger = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const vibre = ms => { if (Son.etat.effets) navigator.vibrate?.(ms); };
const vitesse = () => cfg.vitesse * (perce || charge ? 1.55 : flamme ? 1.12 : 1);
const raqY = () => H - RAQ_BAS;
const entier = (k, d = 0) => { const v = parseInt(Son.lire(k), 10); return Number.isFinite(v) ? v : d; };
const couleurCombo = m => m < 2 ? "#fff" : m === 2 ? CYAN : m === 3 ? "#8cff73" : m === 4 ? "#ffd940" : m === 5 ? "#ff8c26" : "#ff4d73";

// ---------- Niveau ----------
function construire() {
  cfg = reglages(niveau); mesurer(); oublierImages();
  balles = []; briques = []; aliens = []; tirs = []; capsules = []; effets = []; textes = []; banniere = null;
  perdues = 0; combo = 0;
  const f = cfg.forme, cols = f[0].length, l = (W - 32 - 7 * (cols - 1)) / cols, h = 24;
  pasX = l + 7; pasY = h + 7;
  f.forEach((ligne, r) => [...ligne].forEach((ch, i) => {
    if (ch !== "X") return;
    const teinte = 330 - (f.length > 1 ? r / (f.length - 1) : 0) * 130;
    briques.push({ x: 16 + l / 2 + i * pasX, y: haut + 22 + h / 2 + r * pasY, l, h, r, type: "normale", pv: 1, c: `hsl(${teinte} 100% 59%)`, bord: `hsl(${teinte} 100% 75%)` });
  }));
  // Un alien caché dans les deux rangées du bas, puis les blindées ailleurs.
  const a = choix(briques.filter(b => b.r >= f.length - 2));
  a.type = "alien"; a.c = "#4dcc66"; a.bord = "#8bea9c";
  for (const b of melanger(briques.filter(b => b !== a)).slice(0, cfg.blindes)) { b.type = "blindee"; b.pv = 2; b.c = "#9e9e9e"; b.bord = "#d9d9d9"; }
  recentrer(); servir(); etat = "pret";
  titre = { a: `NIVEAU ${niveau}`, b: "Tapote pour lancer" };
}
function recentrer() { raq = { x: W / 2, l: RAQ_L, v: 0, dx: W / 2, rouge: 0, fin: 0 }; minuteur = null; }
function servir() {
  chaine = 0; flamme = charge = arme = perce = false;
  balles = [{ x: raq.x, y: raqY() - 26, vx: 0, vy: 0, perce: false, dedans: new Set() }];
}
function lancer() {
  if (etat !== "pret") return;
  etat = "joue"; titre = null; Son.jouer("lance");
  const a = alea(.35, .65) * Math.PI, v = vitesse();
  for (const b of balles) { b.vx = Math.cos(a) * v; b.vy = -Math.sin(a) * v; }
}

// ---------- Simulation ----------
function avancer(dt) {
  t += dt;
  if (raq.fin && t >= raq.fin) { raq.l = RAQ_L; raq.fin = 0; minuteur = null; bornerRaq(); }
  if (charge && !perce && t - chargeT > 10) { charge = arme = false; texte("⚡ CHARGE PERDUE", W / 2, H / 2, TEXTE); }
  for (const b of [...balles]) bougerBalle(b, dt);
  if (etat !== "joue") return;
  balles = balles.filter(b => b.y < H + 20);
  if (!balles.length) { perdreVie(); return; }
  for (const a of [...aliens]) bougerAlien(a, dt);
  for (const s of tirs) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (toucheRaq(s.x, s.y, 4)) { s.mort = true; retrecir(raq.l * .8, 7); Son.jouer("malus"); vibre(40); }
  }
  tirs = tirs.filter(s => !s.mort && s.y < H + 20 && s.x > -20 && s.x < W + 20);
  for (const k of capsules) { k.y += 170 * dt; if (Math.abs(k.x - raq.x) < raq.l / 2 + 21 && Math.abs(k.y - raqY()) < RAQ_H / 2 + 10) { k.mort = true; attraper(k.type); } }
  capsules = capsules.filter(k => !k.mort && k.y < H + 30);
  if (etat === "joue" && !briques.length && !aliens.length) gagner();
}
function toucheRaq(x, y, r) {
  const dx = Math.max(0, Math.abs(x - raq.x) - raq.l / 2), dy = Math.max(0, Math.abs(y - raqY()) - RAQ_H / 2);
  return dx * dx + dy * dy < r * r;
}
function bougerBalle(b, dt) {
  // Vitesse constante, et jamais trop à plat.
  const v = vitesse(), m = Math.hypot(b.vx, b.vy) || 1;
  let vx = b.vx / m * v, vy = b.vy / m * v;
  if (Math.abs(vy) < v * .22) { vy = (vy > 0 ? 1 : -1) * v * .22; vx = (vx >= 0 ? 1 : -1) * Math.sqrt(v * v - vy * vy); }
  b.vx = vx; b.vy = vy; b.x += vx * dt; b.y += vy * dt;

  if (b.x < BARRE + R) { b.x = BARRE + R; if (b.vx < 0) { b.vx = -b.vx; Son.jouer("rebond"); } }
  if (b.x > W - BARRE - R) { b.x = W - BARRE - R; if (b.vx > 0) { b.vx = -b.vx; Son.jouer("rebond"); } }
  if (b.y < haut + R) {
    b.y = haut + R;
    if (b.vy < 0) { b.vy = -b.vy; if (b.perce) finPerce(b); else Son.jouer("rebond"); }
  }
  if (toucheRaq(b.x, b.y, R)) rebondRaq(b);

  // Briques : la plus proche d'abord ; une balle perforante les traverse toutes.
  let pres = null, dMin = R * R;
  for (const k of [...briques]) {
    const px = borne(b.x, k.x - k.l / 2, k.x + k.l / 2), py = borne(b.y, k.y - k.h / 2, k.y + k.h / 2);
    const d = (b.x - px) ** 2 + (b.y - py) ** 2;
    if (d >= R * R) continue;
    if (b.perce) { toucherBrique(k); continue; }
    if (d < dMin) { dMin = d; pres = { k, px, py }; }
  }
  if (pres) {
    const { k, px, py } = pres;
    let nx = b.x - px, ny = b.y - py, d = Math.hypot(nx, ny), sortie = R - d;
    if (d < 1e-6) {                                                    // centre déjà dans la brique : sortir au plus court
      const ex = k.l / 2 - Math.abs(b.x - k.x), ey = k.h / 2 - Math.abs(b.y - k.y);
      if (ex < ey) { nx = b.x < k.x ? -1 : 1; ny = 0; sortie = ex + R; } else { nx = 0; ny = b.y < k.y ? -1 : 1; sortie = ey + R; }
      d = 1;
    }
    if (arme && !perce) { debutPerce(b); toucherBrique(k); }
    else { rebondir(b, nx / d, ny / d, sortie); toucherBrique(k); }
  }
  for (const a of [...aliens]) {
    if (a.naissance > 0) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (d >= R + 20) { b.dedans.delete(a); continue; }
    if (b.dedans.has(a)) continue;
    if (arme && !perce) debutPerce(b);
    if (b.perce) b.dedans.add(a); else rebondir(b, dx / d, dy / d, R + 20 - d);
    toucherAlien(a);
  }
}
function rebondir(b, nx, ny, sortie) {
  b.x += nx * sortie; b.y += ny * sortie;
  const p = b.vx * nx + b.vy * ny;
  if (p < 0) { b.vx -= 2 * p * nx; b.vy -= 2 * p * ny; }
}
function rebondRaq(b) {
  if (b.y > raqY()) { b.vx = (b.x < raq.x ? -1 : 1) * Math.max(60, Math.abs(b.vx)); return; }   // rattrapée trop bas
  if (b.vy <= 0) return;
  const v = vitesse(), ecart = borne((b.x - raq.x) / (raq.l / 2), -1, 1), mx = Math.sin(Math.PI / 3) * v;
  let dx = Math.sin(ecart * Math.PI / 3) * v * .75 + b.vx * .25;
  dx = borne(dx + borne(raq.v * .22, -v * .45, v * .45), -mx, mx);
  b.vx = dx; b.vy = -Math.sqrt(v * v - dx * dx); b.y = raqY() - RAQ_H / 2 - R;
  Son.jouer("raquette");
  if (charge && !perce && !arme) { arme = true; texte("⚡ ARMÉ : VISE UNE BRIQUE", raq.x, raqY() - 42, CREME); }
  chaine = 0;
}

function marquer(x, y) {
  combo++; const p = 10 * Math.max(1, combo); score += p;
  if (combo % 10 === 0) Son.jouer("palier");
  if (combo > 1) texte(`+${p}  ×${combo}`, x, y, couleurCombo(combo));
}
function toucherBrique(k, parFlamme) {
  if (!briques.includes(k)) return;
  if (k.type === "alien") { reveiller(k); return; }
  if (k.pv > 1 && !perce) { k.pv--; k.fele = true; k.c = "#575757"; k.choc = t; Son.jouer("blinde"); vibre(12); return; }
  briques.splice(briques.indexOf(k), 1);
  effets.push({ g: "brique", x: k.x, y: k.y, l: k.l, h: k.h, c: k.c, t0: t, d: .12 });
  marquer(k.x, k.y); eclats(k.x, k.y, k.c); vibre(8);
  Son.jouer(k.type === "blindee" ? "casse" : "brique");
  if (Math.random() < cfg.chance) capsules.push({ x: k.x, y: k.y, type: cfg.malus.length && Math.random() < cfg.partMalus ? choix(cfg.malus) : choix(cfg.bonus) });
  if (parFlamme || perce) return;
  chaine++;
  if (flamme) { flamme = false; propager(k.x, k.y); }
  else if (chaine === 3) { flamme = true; Son.jouer("feu"); eclats(k.x, k.y, FEU); }
  if (!charge && chaine >= 6) {
    charge = true; chargeT = t; secousse = 6; Son.jouer("charge"); vibre(30); anneau(k.x, k.y, CREME, 80, .4);
    banniere = { a: "⚡ PERFORANT PRÊT", b: "Rattrape la balle, puis vise une brique", t0: t };
  }
}
function propager(x, y) {
  anneau(x, y, FEU, 44, .22);
  for (const k of briques.filter(k => { const nx = Math.abs(k.x - x) / pasX, ny = Math.abs(k.y - y) / pasY; return (nx < .5 && ny < 1.5) || (ny < .5 && nx < 1.5); })) toucherBrique(k, true);
}
function debutPerce(b) {
  arme = false; perce = true; b.perce = true;
  const v = vitesse(); b.vx = borne(b.vx, -v / 2, v / 2); b.vy = -Math.sqrt(v * v - b.vx * b.vx);
  Son.jouer("laser"); secousse = 10;
}
function finPerce(b) {
  b.perce = perce = charge = arme = false; b.dedans.clear();
  Son.jouer("boum"); secousse = 12; eclats(b.x, b.y, FEU); anneau(b.x, b.y, FEU, 98, .4); vibre(35);
}

// ---------- Aliens ----------
function reveiller(k) {
  briques.splice(briques.indexOf(k), 1); vibre(30);
  effets.push({ g: "brique", x: k.x, y: k.y, l: k.l, h: k.h, c: k.c, t0: t, d: .2 });
  aliens.push({ x: k.x, y: k.y, base: k.y - 26, pv: cfg.pv, dessin: Math.floor(Math.random() * 3), v: cfg.patrouille * (Math.random() < .5 ? -1 : 1), age: 0, naissance: .4, tir: 0, feu: 0, brule: 0, blanc: 0 });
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
  if (a.feu > 0) return;                                               // trop paniqué pour tirer
  a.tir += dt;
  if (a.tir >= cfg.tir) {
    a.tir = 0; const dx = raq.x - a.x, dy = raqY() - a.y, d = Math.hypot(dx, dy) || 1;
    tirs.push({ x: a.x, y: a.y, vx: dx / d * cfg.vTir, vy: dy / d * cfg.vTir }); Son.jouer("tir");
  }
}
function toucherAlien(a) {
  a.pv--; a.blanc = t + .08; eclats(a.x, a.y, a.feu > 0 ? FEU : ALIEN); vibre(20);
  Son.jouer(a.pv <= 0 ? "alienMort" : "touche");
  if (a.pv <= 0) { tuer(a); return; }
  if (flamme) { flamme = false; if (a.feu <= 0) { a.brule = 0; Son.jouer("feu"); texte("EN FEU !", a.x, a.y, FEU); } a.feu = 3; }
}
function tuer(a) {
  aliens = aliens.filter(z => z !== a);
  const p = 100 * Math.max(1, combo); score += p;
  if (combo > 1) texte(`+${p}`, a.x, a.y, couleurCombo(combo));
  eclats(a.x, a.y, ALIEN); eclats(a.x, a.y, "#fff");
}

// ---------- Bonus ----------
function retrecir(l, duree, type = "petit") {
  raq.l = borne(l, RAQ_L * .55, RAQ_L * 1.7); raq.fin = t + duree; if (type === "petit") raq.rouge = t + .12;
  minuteur = { b: BONUS[type].b, c: BONUS[type].c, t0: t, d: duree }; bornerRaq();
}
function attraper(type) {
  const k = BONUS[type]; texte(k.nom, raq.x, raqY() - 42, k.c, 18); vibre(15);
  Son.jouer(k.mal ? "malus" : type === "vie" ? "vie" : "bonus");
  if (type === "grand") retrecir(raq.l * 1.4, 10, "grand");
  if (type === "petit") retrecir(raq.l * .7, 8);
  if (type === "vie") vies = Math.min(6, vies + 1);
  if (type === "multi") for (const b of [...balles]) for (const d of [.4, -.4]) {
    if (balles.length >= 150) return;
    const a = Math.atan2(b.vy, b.vx) + d, v = vitesse();
    balles.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, perce: false, dedans: new Set() });
  }
}
function bornerRaq() { const m = BARRE + raq.l / 2 + 2; raq.x = borne(raq.x, m, W - m); }

// ---------- Fins ----------
function record() { if (score > entier("bz_record")) Son.ecrire("bz_record", score); }
function perdreVie() {
  vies--; perdues++; combo = 0; tirs = []; capsules = []; vibre(60);
  if (vies <= 0) { Son.jouer("gameOver"); record(); finir(false, 0); return; }
  Son.jouer("perdu"); recentrer(); servir(); etat = "pret"; banniere = null;
  titre = { a: "BALLE PERDUE", b: "Tapote pour relancer" };
}
function gagner() {
  const bonus = combo > 1 ? combo * 50 : 0, e = Math.max(0, 3 - perdues);
  score += bonus; record(); Son.jouer("gagne");
  Son.ecrire("bz_etoiles" + niveau, Math.max(e, entier("bz_etoiles" + niveau, -1)));
  Son.ecrire("bz_debloque", Math.max(entier("bz_debloque", 1), Math.min(FORMES.length, niveau + 1)));
  finir(true, bonus, e);
}
function finir(gagne, bonus, e = 0) {
  etat = "fin"; const dernier = gagne && niveau === FORMES.length;
  $("etoiles").hidden = !gagne; $("etoiles").textContent = "★".repeat(e) + "☆".repeat(3 - e); $("etoiles").setAttribute("aria-label", `${e} étoiles sur 3`);
  $("finTitre").textContent = !gagne ? "GAME OVER" : dernier ? "DÉMO TERMINÉE" : `NIVEAU ${niveau} RÉUSSI`;
  $("finDetail").textContent = [bonus ? `Combo ×${combo} : +${bonus}` : "", dernier ? "Bravo ! La suite arrive bientôt." : ""].filter(Boolean).join("\n");
  $("finDetail").hidden = !$("finDetail").textContent;
  $("finScore").textContent = score.toLocaleString("fr-FR");
  $("btnSuite").hidden = !gagne || dernier;
  $("btnPause").hidden = true; $("fin").hidden = false;
}

// ---------- Effets ----------
function eclats(x, y, k) { for (let i = 0; i < 8; i++) { const a = alea(0, 2 * Math.PI), v = alea(57, 157); effets.push({ g: "braise", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 2.5, c: k, t0: t, d: .35 }); } }
function anneau(x, y, k, r, d) { effets.push({ g: "anneau", x, y, c: k, r, t0: t, d }); }
function texte(s, x, y, k, taille = 16) { if (textes.length > 14) textes.shift(); textes.push({ s, x, y, c: k, taille, t0: t, d: taille > 16 ? .8 : .55 }); }

// ---------- Dessin ----------
const images = {};
function halo(k, r, cle) {                       // halo préparé une fois : bien plus léger que des ombres en direct
  return images[cle] ??= (() => { const i = document.createElement("canvas"); i.width = i.height = r * 4; const g = i.getContext("2d"), d = g.createRadialGradient(r * 2, r * 2, 0, r * 2, r * 2, r * 2); d.addColorStop(0, k); d.addColorStop(1, "transparent"); g.fillStyle = d; g.fillRect(0, 0, r * 4, r * 4); return i; })();
}
function imageAlien(n, pose, k) {
  return images[`a${n}${pose}${k}`] ??= (() => {
    const p = 4, z = 3, i = document.createElement("canvas"); i.width = (11 * p + 16) * z; i.height = (8 * p + 16) * z;
    const g = i.getContext("2d"), [lignes, autre] = DESSINS[n], l = pose ? [...lignes.slice(0, 7), autre] : lignes; g.scale(z, z); g.fillStyle = k;
    for (const flou of [12, 0]) { g.shadowColor = k; g.shadowBlur = flou; l.forEach((s, y) => [...s].forEach((v, x) => { if (v === "1") g.fillRect(8 + x * p, 8 + y * p, p, p); })); }
    return i;
  })();
}
function rond(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); }
function boite(x, y, l, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x - l / 2, y - h / 2, l, h, r); else c.rect(x - l / 2, y - h / 2, l, h); }
function ecrire(s, x, y, taille, k, al = "center", poids = 800) { c.font = `${poids} ${taille}px ${POLICE}`; c.fillStyle = k; c.textAlign = al; c.textBaseline = "middle"; c.fillText(s, x, y); return c.measureText(s).width; }

function dessiner() {
  c.setTransform(ech, 0, 0, ech, 0, 0); c.clearRect(0, 0, W, H);
  if (etat === "menu") return;
  c.save();
  if (secousse > .3) { c.translate(alea(-secousse, secousse), alea(-secousse, secousse)); if (etat !== "pause") secousse *= .86; }
  const acier = c.createLinearGradient(0, 0, 0, haut + 6); acier.addColorStop(0, "#d5dbe8"); acier.addColorStop(1, "#8790a6");
  c.fillStyle = "#a3adc2"; c.fillRect(0, haut, BARRE, H - haut); c.fillRect(W - BARRE, haut, BARRE, H - haut); c.fillStyle = acier; c.fillRect(0, haut - BARRE, W, BARRE);

  for (const k of briques) {
    const x = k.x + (k.choc && t - k.choc < .09 ? Math.sin((t - k.choc) * 140) * 2 : 0);
    boite(x, k.y, k.l, k.h, 6); c.fillStyle = k.c; c.fill(); c.strokeStyle = k.bord; c.lineWidth = 1; c.stroke();
    if (k.type === "alien") { c.fillStyle = "#0a0a0ad9"; for (const s of [-1, 1]) c.fillRect(x + s * k.l * .17 - 3, k.y - 4.4, 6, 6); }
    if (k.fele) { c.beginPath(); c.moveTo(x - 6, k.y - 11); c.lineTo(x + 2, k.y - 2); c.lineTo(x - 3, k.y + 3); c.lineTo(x + 5, k.y + 11); c.strokeStyle = "#ffffffb3"; c.stroke(); }
  }
  for (const k of capsules) {
    const b = BONUS[k.type]; boite(k.x, k.y, 42, 20, 10); c.fillStyle = "#141414f2"; c.fill(); c.strokeStyle = b.c + "55"; c.lineWidth = 6; c.stroke(); c.strokeStyle = b.c; c.lineWidth = 2; c.stroke(); ecrire(b.b, k.x, k.y + 1, 15, b.c);
  }
  for (const s of tirs) { c.drawImage(halo("#ff596baa", 8, "tir"), s.x - 14, s.y - 14, 28, 28); rond(s.x, s.y, 4); c.fillStyle = ENNEMI; c.fill(); }
  for (const a of aliens) {
    const k = a.blanc > t ? "#ffffff" : a.feu > 0 ? FEU : ALIEN, z = 1 - .65 * (a.naissance / .4), l = 60 * z, h = 48 * z;
    if (a.feu > 0) for (let i = -2; i <= 2; i++) {
      const fh = 28 + Math.sin(t * 17 + i * 2) * 9, x = a.x + i * 7.5;
      for (const [q, kf] of [[1, "#ff7a1a"], [.5, "#ffdb52"]]) { c.beginPath(); c.moveTo(x - 8 * q, a.y - 5); c.quadraticCurveTo(x - 8 * q, a.y - 5 - fh * .72 * q, x, a.y - 5 - fh * q); c.quadraticCurveTo(x + 8 * q, a.y - 5 - fh * .72 * q, x + 8 * q, a.y - 5); c.fillStyle = kf; c.fill(); }
    }
    c.globalAlpha = 1 - a.naissance / .4; c.drawImage(imageAlien(a.dessin, Math.floor(t * 2) % 2, k), a.x - l / 2, a.y - h / 2, l, h); c.globalAlpha = 1;
  }

  const y = raqY();
  if (charge && !arme && !perce) { const q = .5 + .5 * Math.sin(t * 7); boite(raq.x, y, raq.l + 26 + q * 8, RAQ_H + 22 + q * 4, 20); c.strokeStyle = `rgba(255,242,204,${.35 + .6 * (1 - q)})`; c.lineWidth = 2.5; c.stroke(); }
  boite(raq.x, y, raq.l, RAQ_H, RAQ_H / 2); c.fillStyle = raq.rouge > t ? ENNEMI : CYAN; c.fill();
  const chaud = charge || perce;
  for (const b of balles) {
    if (chaud || flamme) { const r = chaud ? 24 : 17; c.drawImage(halo(chaud ? "#fff0b8" : "#ff8a1f", 24, chaud ? "h2" : "h1"), b.x - r, b.y - r, r * 2, r * 2); }
    rond(b.x, b.y, R); c.fillStyle = chaud ? "#fff5cc" : "#fafaff"; c.fill();
  }

  effets = effets.filter(e => t - e.t0 < e.d);
  for (const e of effets) {
    const q = borne((t - e.t0) / e.d, 0, 1); c.globalAlpha = 1 - q;
    if (e.g === "braise") { rond(e.x + e.vx * (t - e.t0), e.y + e.vy * (t - e.t0), e.r * (1 - q * .8)); c.fillStyle = e.c; c.fill(); }
    else if (e.g === "trace") { const r = 17 * (1 - q * .9); c.drawImage(halo(e.c, 24, e.c === "#fff0b8" ? "h2" : "h1"), e.x - r, e.y - r, r * 2, r * 2); }
    else if (e.g === "anneau") { rond(e.x, e.y, 8 + (e.r - 8) * q); c.strokeStyle = e.c; c.lineWidth = 4; c.stroke(); }
    else { boite(e.x, e.y, e.l * (1 - q), e.h * (1 - q), 4); c.fillStyle = e.c; c.fill(); }
  }
  c.globalAlpha = 1; c.restore();

  // Affichage du haut
  const h1 = haut - 44, h2 = haut - 19;
  ecrire(`SCORE  ${score}`, 62, h1, 19, TEXTE, "left"); ecrire(`♥\uFE0E ${vies}`, W - 18, h1, 19, VIE, "right");
  if (combo > 1) ecrire(`COMBO ×${combo}${combo >= 10 ? " 🔥" : ""}`, 62, h2, 20, couleurCombo(combo), "left");
  if (minuteur) {
    const reste = borne(1 - (t - minuteur.t0) / minuteur.d, 0, 1);
    c.beginPath(); c.arc(W - 30, h2 - 1, 12, -Math.PI / 2, -Math.PI / 2 + reste * 2 * Math.PI); c.strokeStyle = minuteur.c; c.lineWidth = 3; c.stroke(); ecrire(minuteur.b, W - 30, h2, 11, minuteur.c);
  }
  textes = textes.filter(e => t - e.t0 < e.d);
  for (const e of textes) {
    const q = (t - e.t0) / e.d; c.globalAlpha = 1 - q; c.font = `800 ${e.taille}px ${POLICE}`; const m = c.measureText(e.s).width / 2 + 10;
    ecrire(e.s, borne(e.x, m, W - m), e.y - 32 * q, e.taille, e.c);
  }
  c.globalAlpha = 1;
  if (banniere) {
    const q = t - banniere.t0; if (q > 2) banniere = null;
    else { c.globalAlpha = Math.min(1, q / .18, (2 - q) / .4); ecrire(banniere.a, W / 2, H / 2 - 70, 28, CREME); ecrire(banniere.b, W / 2, H / 2 - 42, 16, TEXTE, "center", 600); c.globalAlpha = 1; }
  }
  if (titre && etat !== "pause") { ecrire(titre.a, W / 2, H / 2, 36, "#fff", "center", 900); ecrire(titre.b, W / 2, H / 2 + 34, 17, TEXTE, "center", 600); }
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
  if (etat === "pret") { t += dt; for (const b of balles) { b.x = raq.x; b.y = raqY() - 26; } return; }
  reste += dt;
  while (reste >= PAS && etat === "joue") { reste -= PAS; avancer(PAS); }
  if (etat !== "joue") { reste = 0; return; }
  if ((flamme || charge || perce) && t - traceT > .016) {
    traceT = t; for (const b of balles.slice(0, 20)) effets.push({ g: "trace", x: b.x + alea(-4, 4), y: b.y + alea(-4, 4), c: charge || perce ? "#fff0b8" : "#ff8a1f", t0: t, d: .3 });
  }
}
function boucle(ms) { const dt = Math.min(.05, (ms - avant) / 1000 || 0); avant = ms; trame(dt); dessiner(); requestAnimationFrame(boucle); }

function mesurer() {
  const r = $("scene").getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1); if (!r.width) return;
  const l = Math.round(r.width * d), h = Math.round(r.height * d);
  if (cv.width !== l || cv.height !== h) { cv.width = l; cv.height = h; }
  ech = l / W; H = h / ech;
  if (etat === "menu" || etat === "fin") haut = 72 + (parseFloat(getComputedStyle($("menu")).paddingTop) - 20 || 0) * W / r.width;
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
  if (e.key.startsWith("Arrow")) touches.add(e.key);
  if (e.key === " " && etat === "pret") { e.preventDefault(); Son.reveiller(); lancer(); }
  if (e.key === "Escape") { if (etat === "pause") reprendre(); else pauser(); }
});
addEventListener("keyup", e => touches.delete(e.key));

// Android peut vider les images préparées (arrière-plan, mémoire) : on les refait à chaque niveau et au retour.
function oublierImages() { for (const k in images) delete images[k]; }
function accueil() {
  etat = "menu"; $("pause").hidden = $("fin").hidden = $("btnPause").hidden = true; $("menu").hidden = false;
  const max = borne(entier("bz_debloque", 1), 1, FORMES.length);
  $("record").textContent = entier("bz_record").toLocaleString("fr-FR");
  $("btnJouer").textContent = max > 1 ? "CONTINUER" : "JOUER"; $("btnJouer").onclick = () => jouer(max);
  $("niveaux").replaceChildren(...FORMES.map((_, i) => {
    const b = document.createElement("button"), s = document.createElement("small"), e = entier("bz_etoiles" + (i + 1), -1);
    b.append(String(i + 1), s); b.disabled = i + 1 > max; s.textContent = b.disabled ? "🔒" : e < 0 ? "☆☆☆" : "★".repeat(e) + "☆".repeat(3 - e);
    b.setAttribute("aria-label", `Niveau ${i + 1}` + (b.disabled ? ", verrouillé" : "")); b.onclick = () => jouer(i + 1); return b;
  }));
  Son.musique("menu");
}
function jouer(n, garder) {
  Son.reveiller(); Son.jouer("clic"); niveau = n;
  if (garder) vies = Math.min(5, vies + 1); else { score = 0; vies = 3; }
  $("menu").hidden = $("fin").hidden = $("pause").hidden = true; $("btnPause").hidden = false;
  etat = "menu"; construire(); Son.musique("niveau" + n);
  if (history.state !== "jeu") history.pushState("jeu", "");
}
function pauser() {
  if (etat !== "joue" && etat !== "pret") return;
  avantPause = etat; etat = "pause"; touches.clear(); doigt = null; Son.jouer("pause"); reglagesSon(); $("btnPause").hidden = true; $("pause").hidden = false;
}
function reprendre() { etat = avantPause; raq.dx = raq.x; $("pause").hidden = true; $("btnPause").hidden = false; Son.reveiller(); Son.jouer("reprise"); }
function reglagesSon() {
  const m = Son.etat.musique ? "ON" : "OFF"; $("btnMusique").textContent = "♪ " + m; $("btnM").textContent = "MUSIQUE " + m; $("btnE").textContent = "EFFETS " + (Son.etat.effets ? "ON" : "OFF");
}
// Le bouton retour d'Android met en pause, puis ramène au menu, au lieu de fermer le jeu.
function quitter() { if (history.state === "jeu") history.back(); else accueil(); }
addEventListener("popstate", () => { if (etat === "joue" || etat === "pret") { pauser(); history.pushState("jeu", ""); } else if (etat !== "menu") accueil(); });

$("btnPause").onclick = pauser; $("btnReprendre").onclick = reprendre;
$("btnRecommencer").onclick = $("btnRejouer").onclick = () => jouer(niveau);
$("btnSuite").onclick = () => jouer(niveau + 1, true);
$("btnAccueil").onclick = $("btnFinAccueil").onclick = () => { Son.jouer("clic"); quitter(); };
$("btnMusique").onclick = $("btnM").onclick = () => { Son.reveiller(); Son.basculer("musique"); Son.jouer("clic"); reglagesSon(); };
$("btnE").onclick = () => { Son.basculer("effets"); Son.jouer("clic"); reglagesSon(); };
document.addEventListener("pointerup", () => Son.reveiller());
document.addEventListener("visibilitychange", () => { if (document.hidden) { pauser(); Son.dormir(); } else { oublierImages(); Son.reveiller(); } });
document.addEventListener("contextmenu", e => e.preventDefault());

// ---------- Installation sur l'écran d'accueil ----------
const installe = matchMedia("(display-mode: standalone),(display-mode: fullscreen)").matches || navigator.standalone;
let invite = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; $("btnInstaller").hidden = false; });
addEventListener("appinstalled", () => { invite = null; $("btnInstaller").hidden = true; aide("C'est installé ! Brickzor est sur ton écran d'accueil."); });
function aide(s) { $("aide").textContent = s; $("aide").hidden = false; }
if (!installe && /Android|iPhone|iPad/.test(navigator.userAgent)) $("btnInstaller").hidden = false;
$("btnInstaller").onclick = async () => {
  Son.jouer("clic");
  if (invite) { const i = invite; invite = null; i.prompt(); await i.userChoice; return; }
  aide(/iPhone|iPad/.test(navigator.userAgent) ? "Dans Safari, touche Partager, puis « Sur l'écran d'accueil »." : "Ouvre le menu ⋮ de Chrome, puis touche « Ajouter à l'écran d'accueil ».");
};
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

cv.addEventListener("contextrestored", oublierImages);
$("hibou").innerHTML = DESSINS[0][0].map((l, y) => [...l].map((v, x) => v === "1" ? `<rect x="${x}" y="${y}" width="1.03" height="1.03"/>` : "").join("")).join("");
addEventListener("resize", mesurer); reglagesSon(); mesurer(); accueil(); requestAnimationFrame(boucle);
