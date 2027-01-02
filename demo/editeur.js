// Brickzor web : l'éditeur de niveaux et la liste « Mes niveaux ».
// Les codes de partage BRICKINV1 sont les mêmes que sur iPhone, dans les deux sens.
"use strict";
window.Editeur = (() => {
  const TAILLES = [["Grande", 7, 16], ["Moyenne", 9, 18], ["Petite", 11, 20], ["Mini", 14, 24]], LIMITE = 3, COULEURS_LIBRES = 3, PREFIXE = "BRICKINV1:";
  const TYPES = [[".", "Vide"], ["X", "Brique"], ["O", "Blindée"], ["B", "Trésor"], ["@", "Alien"], ["M", "Métal"]];
  const DONS = [["B", "?"], ["P", "P+"], ["V", "♥"], ["U", "×3"], ["L", "S"]];
  const toile = $("edGrille"), g = toile.getContext("2d");
  let niv, type = "X", couleur = {}, don = "B", index = null, sauve = "", trace = null;

  // ---------- Niveaux gardés sur le téléphone ----------
  const lireJSON = (k, d) => { try { return JSON.parse(Son.lire(k)) ?? d; } catch { return d; } };
  const liste = () => { const l = lireJSON("bz_perso", []); return Array.isArray(l) ? l.map(assainir).filter(Boolean) : []; };
  const garder = l => Son.ecrire("bz_perso", JSON.stringify(l));
  const moi = () => { let k = Son.lire("bz_createur"); if (!k) { k = crypto.randomUUID?.().toUpperCase() ?? String(Math.random()).slice(2); Son.ecrire("bz_createur", k); } return k; };
  const creations = () => liste().filter(k => !k.imported).length;
  const cassable = p => p.some(l => /[^ .M]/.test(l));
  // Un code reçu peut être abîmé ou trafiqué : on ne garde que ce qu'on connaît, dans des limites raisonnables.
  function assainir(k) {
    const texteOK = a => Array.isArray(a) && a.length > 0 && a.length <= 24 && a.every(l => typeof l === "string" && l.length <= 14);
    if (!k || !texteOK(k.pattern)) return null;
    const grille = k.pattern.map(l => l.replace(/[^X1-8O@MBPVULRF]/g, ".")); if (!cassable(grille)) return null;
    const ent = (v, a, b, d) => Number.isFinite(v) ? borne(Math.round(v), a, b) : d, r = { name: String(k.name ?? "").trim().slice(0, 30) || "Niveau importé", pattern: grille };
    if (texteOK(k.colors) && k.colors.some(l => /[1-8]/.test(l))) r.colors = k.colors.map(l => l.replace(/[^1-8]/g, "."));
    r.strongAttacks = k.strongAttacks === true; r.attackSpeed = ent(k.attackSpeed, 1, 5, 3); r.hasBoss = k.hasBoss === true;
    if (r.hasBoss) Object.assign(r, { bossAttackSpeed: ent(k.bossAttackSpeed, 1, 5, 3), bossHP: ent(k.bossHP, 1, 30, 8), bossRage: k.bossRage === true, bossSlime: k.bossRage === true && k.bossSlime === true });
    if (k.imported === true) r.imported = true; if (typeof k.creator === "string") r.creator = k.creator.slice(0, 60);
    return r;
  }
  function coder(k) { const { imported, ...r } = k, o = new TextEncoder().encode(JSON.stringify(r)); return PREFIXE + btoa(String.fromCharCode(...o)); }
  function decoder(s) {
    return s.split(PREFIXE).slice(1).map(p => { try { const b = atob(p.match(/^[A-Za-z0-9+/=]*/)[0]); return assainir(JSON.parse(new TextDecoder().decode(Uint8Array.from(b, x => x.charCodeAt(0))))); } catch { return null; } }).filter(Boolean);
  }
  // Ce qui fait partie de l'Éditeur Pro sur iPhone : on peut l'essayer, pas l'enregistrer.
  function pro(k) {
    const u = []; if (k.hasBoss) u.push("le boss"); if (k.pattern.some(l => /[PVUL]/.test(l))) u.push("le choix du trésor");
    if ([...k.pattern, ...(k.colors || [])].some(l => [...l].some(x => x > String(COULEURS_LIBRES) && x <= "8"))) u.push("les couleurs Pro");
    return u;
  }
  const phrase = l => l.length < 2 ? l[0] : l.slice(0, -1).join(", ") + " et " + l.at(-1);

  // ---------- Écran Niveaux : mes niveaux ----------
  function listerPerso() {
    const l = liste(); $("persoTitre").textContent = `MES NIVEAUX · ${creations()}/${LIMITE} CRÉATIONS`; $("persoVide").hidden = l.length > 0;
    $("grillePerso").replaceChildren(...l.map((k, i) => { const b = document.createElement("button"); b.className = "perso"; b.textContent = k.name; if (k.imported) { const s = document.createElement("small"); s.textContent = "REÇU"; b.append(s); } b.onclick = () => { Son.jouer("clic"); actions(i); }; return b; }));
  }
  function actions(i) {
    const k = liste()[i];
    dialogue(k.name, "", [["JOUER", () => jouerPerso(k)], ["MODIFIER", () => ouvrir(k, i), "gris"], ["PARTAGER", () => partager(k), "gris"],
      ["SUPPRIMER", () => dialogue(`Supprimer « ${k.name} » ?`, "Cette action est définitive.", [["SUPPRIMER", () => { const l = liste(); l.splice(i, 1); garder(l); listerPerso(); bulle("Niveau supprimé"); }, "rose"], ["ANNULER", null, "gris"]]), "rose"], ["ANNULER", null, "gris"]]);
  }
  async function partager(k) {
    const s = `🎮 Niveau Brickzor : « ${k.name} »\nOuvre le jeu → NIVEAUX → IMPORTER, puis colle ce code :\n\n${coder(k)}`;
    if (navigator.share) { try { await navigator.share({ text: s }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(s); bulle("Code copié : colle-le dans un message"); } catch { dialogue("CODE DU NIVEAU", "Copie ce texte et envoie-le.", [["OK"]], { valeur: s, long: true }); }
  }
  function importer() {
    dialogue("IMPORTER UN NIVEAU", "Colle le code reçu (il commence par BRICKINV1:). Ceux de l'iPhone marchent aussi.", [["IMPORTER", v => {
      const recus = decoder(v); if (!recus.length) { bulle("Code invalide ou niveau injouable"); return; }
      const l = liste(); let n = 0, deja = 0, plein = 0;
      for (const k of recus) {
        const cle = x => JSON.stringify([x.pattern, x.colors, x.hasBoss, x.bossRage, x.bossSlime]), mien = k.creator === moi(); delete k.imported;
        if (l.some(x => cle(x) === cle(k))) { deja++; continue; }
        if (mien && l.filter(x => !x.imported).length >= LIMITE) { plein++; continue; }
        if (!mien) k.imported = true; l.push(k); n++;
      }
      garder(l); listerPerso(); bulle([n ? n + (n > 1 ? " niveaux importés ✓" : " niveau importé ✓") : "", deja ? "Déjà présent" : "", plein ? "Tes emplacements sont pleins" : ""].filter(Boolean).join(" · "));
    }], ["ANNULER", null, "gris"]], { aide: "BRICKINV1:…", long: true });
  }

  // ---------- Éditeur ----------
  const vierge = (n = 2) => ({ name: "", pattern: Array(TAILLES[n][2]).fill(".".repeat(TAILLES[n][1])), strongAttacks: false, attackSpeed: 3, hasBoss: false, bossAttackSpeed: 3, bossHP: 8, bossRage: false, bossSlime: false });
  const aGarder = k => { const r = { ...k }; if (!r.colors?.some(l => /[1-8]/.test(l))) delete r.colors; return r; };
  const copie = () => JSON.stringify(aGarder(niv));
  function ouvrir(k, i = null) {
    etat = "menu";
    const b = k ? null : lireJSON("bz_brouillon", null);
    niv = { ...vierge(), ...(k ? JSON.parse(JSON.stringify(k)) : b && assainir(b) || {}) }; if (!k && !b) niv.name = ""; index = i; delete niv.imported; sauve = k ? copie() : "";
    montrer("editeur"); Son.musique("menu"); barre(); redimensionner(); if (b && !k) bulle("Brouillon restauré");
  }
  function garderBrouillon() { if (ecran === "editeur" && niv && index === null && cassable(niv.pattern) && copie() !== sauve) Son.ecrire("bz_brouillon", JSON.stringify(aGarder(niv))); }
  const taille = () => TAILLES.findIndex(k => k[1] === niv.pattern[0].length && k[2] === niv.pattern.length);
  function mesures() {
    const cols = Math.max(...niv.pattern.map(l => l.length)), rangs = niv.pattern.length, lo = W - 32, l = (lo - 7 * (cols - 1)) / cols;
    return { cols, rangs, l, h: Math.min(24, (raqY() - 105 - haut - 22 - 7 * (rangs - 1)) / rangs) };
  }
  let z = 1;
  function redimensionner() {
    if (ecran !== "editeur" || !niv) return;
    const r = toile.parentElement.getBoundingClientRect(), d = Math.min(2.5, devicePixelRatio || 1), hReel = raqY() - haut + 30;
    z = Math.min(r.width / W, r.height / hReel); toile.style.width = W * z + "px"; toile.style.height = hReel * z + "px"; toile.width = W * z * d; toile.height = hReel * z * d; g.setTransform(z * d, 0, 0, z * d, 0, 0); tracer();
  }
  const lettre = (r, i) => niv.pattern[r][i] || ".", teinte = (r, i) => +(niv.colors?.[r]?.[i]) || 0;
  function tracer() {
    const m = mesures(), fond = raqY() - haut; g.clearRect(0, 0, W, 2000); g.fillStyle = "#a3adc2"; g.fillRect(0, 0, W, 4); g.fillRect(0, 0, 4, fond + 30); g.fillRect(W - 4, 0, 4, fond + 30);
    g.fillStyle = CYAN + "66"; g.beginPath(); g.roundRect?.(W / 2 - RAQ_L / 2, fond - 7, RAQ_L, 15, 7); g.fill();
    for (let r = 0; r < m.rangs; r++) for (let i = 0; i < m.cols; i++) {
      const x = 16 + i * (m.l + 7), y = 22 + r * (m.h + 7), ch = lettre(r, i), k = ch >= "1" && ch <= "8" ? +ch : teinte(r, i);
      g.beginPath(); if (g.roundRect) g.roundRect(x, y, m.l, m.h, Math.min(6, m.h / 2.4)); else g.rect(x, y, m.l, m.h);
      if (ch === ".") { g.strokeStyle = "#ffffff2e"; g.lineWidth = 1; g.stroke(); continue; }
      g.fillStyle = k ? COULEURS[k - 1] : ch === "X" ? `hsl(${330 - r / Math.max(1, m.rangs - 1) * 130} 100% 59%)` : ch === "O" ? "#9e9e9e" : ch === "M" ? "#666e80" : ch === "@" ? "#4dcc66" : PIEGES[ch] ? "#8f1a2e" : OR; g.fill(); g.strokeStyle = "#ffffffaa"; g.stroke();
      const s = ch === "@" ? "••" : ch === "B" ? "?" : TRESORS[ch] ? BONUS[TRESORS[ch]].b : PIEGES[ch] ? BONUS[PIEGES[ch]].b : ch === "O" ? "2" : ch === "M" ? "▪ ▪" : "";
      if (s) { g.fillStyle = "#101010cc"; g.font = `900 ${Math.min(14, m.h * .75)}px ${POLICE}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x + m.l / 2, y + m.h / 2 + 1); }
    }
  }
  const change = (l, i, x) => l.slice(0, i).padEnd(i, ".") + x + l.slice(i + 1);
  function peindre(e) {
    const r = toile.getBoundingClientRect(), m = mesures(), i = Math.floor(((e.clientX - r.left) / z - 16 + 3.5) / (m.l + 7)), n = Math.floor(((e.clientY - r.top) / z - 22 + 3.5) / (m.h + 7));
    if (i < 0 || n < 0 || i >= m.cols || n >= m.rangs || trace === n + "," + i) return;
    trace = n + "," + i; const k = couleur[type] || 0, ch = type === "X" && k ? String(k) : type === "B" ? don : type;
    niv.pattern[n] = change(niv.pattern[n].padEnd(m.cols, "."), i, ch);
    const plan = type !== "." && type !== "X" && k ? String(k) : ".";
    if (plan !== "." || niv.colors) { niv.colors ??= Array(m.rangs).fill(".".repeat(m.cols)); niv.colors[n] = change((niv.colors[n] || "").padEnd(m.cols, "."), i, plan); }
    tracer();
  }
  let px = 0, py = 0;
  toile.addEventListener("pointerdown", e => { try { toile.setPointerCapture(e.pointerId); } catch {} trace = ""; px = e.clientX; py = e.clientY; peindre(e); });
  toile.addEventListener("pointermove", e => {     // un geste rapide saute des cases : on repasse par tout le trajet
    if (trace === null) return;
    const x = px, y = py, n = Math.ceil(Math.hypot(e.clientX - x, e.clientY - y) / 6);
    for (let i = 1; i <= n; i++) peindre({ clientX: x + (e.clientX - x) * i / n, clientY: y + (e.clientY - y) * i / n });
    px = e.clientX; py = e.clientY;
  });
  for (const k of ["pointerup", "pointercancel"]) toile.addEventListener(k, () => { trace = null; garderBrouillon(); });

  function bouton(s, actif, f, style) { const b = document.createElement("button"); b.textContent = s; b.className = actif ? "actif" : ""; b.setAttribute("aria-pressed", !!actif); Object.assign(b.style, style); b.onclick = () => { Son.jouer("clic"); f(); }; return b; }
  function barre() {
    $("edTaille").textContent = TAILLES[taille()]?.[0].toUpperCase() ?? "PERSO"; $("edBoss").textContent = "BOSS : " + (niv.hasBoss ? "OUI" : "NON");
    $("edTypes").replaceChildren(...TYPES.map(([k, s]) => bouton(s, type === k, () => { type = k; barre(); })));
    const o = [];
    if (type === "B") for (const [k, s] of DONS) o.push(bouton(s + (k === "B" ? "" : " ⋆"), don === k, () => { don = k; barre(); }));
    else if (type === "@") { o.push(bouton("GROS TIRS : " + (niv.strongAttacks ? "OUI" : "NON"), niv.strongAttacks, () => { niv.strongAttacks = !niv.strongAttacks; barre(); }), bouton("VITESSE " + niv.attackSpeed + "/5", false, () => { niv.attackSpeed = niv.attackSpeed % 5 + 1; barre(); })); }
    else if (type !== ".") { o.push(bouton("A", !couleur[type], () => { couleur[type] = 0; barre(); })); COULEURS.forEach((k, i) => o.push(Object.assign(bouton(i >= COULEURS_LIBRES ? "⋆" : "", couleur[type] === i + 1, () => { couleur[type] = i + 1; barre(); }, { background: k, color: "#111" }), { ariaLabel: `Couleur ${i + 1}` }))); }
    $("edOptions").replaceChildren(...o);
  }
  function reglerBoss() {
    const oui = v => v ? "OUI" : "NON", f = (s, a, k) => [s, () => { a(); barre(); reglerBoss(); }, k];
    dialogue("BOSS DE FIN DE NIVEAU", "", [f("BOSS : " + oui(niv.hasBoss), () => niv.hasBoss = !niv.hasBoss),
      ...(niv.hasBoss ? [f(`VIE : ${niv.bossHP}`, () => niv.bossHP = niv.bossHP >= 20 ? 4 : niv.bossHP + 2, "gris"), f(`VITESSE DES TIRS : ${niv.bossAttackSpeed}/5`, () => niv.bossAttackSpeed = niv.bossAttackSpeed % 5 + 1, "gris"),
        f("RAGE : " + oui(niv.bossRage), () => { niv.bossRage = !niv.bossRage; if (!niv.bossRage) niv.bossSlime = false; }, "gris"), f("MORVE : " + oui(niv.bossSlime), () => { niv.bossSlime = !niv.bossSlime; if (niv.bossSlime) niv.bossRage = true; }, "gris")] : []), ["OK", null, "or"]]);
  }
  function changerTaille() {
    const n = (taille() + 1) % TAILLES.length, [nom, cols, rangs] = TAILLES[n]; let perdues = 0;
    niv.pattern.forEach((l, r) => [...l].forEach((ch, i) => { if (ch !== "." && (r >= rangs || i >= cols)) perdues++; }));
    const faire = () => { const ajuster = a => Array.from({ length: rangs }, (_, r) => (a[r] || "").slice(0, cols).padEnd(cols, ".")); niv.pattern = ajuster(niv.pattern); if (niv.colors) niv.colors = ajuster(niv.colors); barre(); redimensionner(); };
    if (perdues) dialogue(`Passer en « ${nom} » ?`, `${perdues} brique${perdues > 1 ? "s" : ""} hors du nouveau cadre ${perdues > 1 ? "seront supprimées" : "sera supprimée"}.`, [["CONTINUER", faire], ["ANNULER", null, "gris"]]); else faire();
  }
  function sauver() {
    if (!cassable(niv.pattern)) { bulle("Ajoute au moins une brique cassable"); return; }
    const u = pro(niv);
    if (u.length) { dialogue("ÉDITEUR PRO", `Ton niveau utilise ${phrase(u)}. Tu peux l'essayer avec TESTER, mais l'Éditeur Pro n'existe pas encore sur Android, donc il ne peut pas être enregistré.`, [["OK"]]); return; }
    const plein = creations() >= LIMITE, existe = index !== null && liste()[index], defaut = niv.name || `Création ${creations() + 1}`;
    const poser = remplacer => v => {
      const l = liste(), k = aGarder({ ...niv, name: v.trim().slice(0, 30) || defaut, creator: remplacer ? l[index]?.creator ?? moi() : moi() });
      if (remplacer) { if (l[index].imported) k.imported = true; l[index] = k; } else { l.push(k); index = l.length - 1; }
      garder(l); niv.name = k.name; sauve = copie(); Son.ecrire("bz_brouillon", ""); Son.jouer("confirme"); bulle(`« ${k.name} » enregistré ✓`);
    };
    if (!existe && plein) { dialogue("EMPLACEMENTS PLEINS", `Tu as déjà ${LIMITE} créations. Supprimes-en une dans NIVEAUX pour enregistrer celle-ci.`, [["OK"]]); return; }
    dialogue(existe ? "ENREGISTRER" : "NOM DU NIVEAU", "", [...(existe ? [["REMPLACER", poser(true)]] : []), ...(plein ? [] : [[existe ? "GARDER UNE COPIE" : "ENREGISTRER", poser(false), existe ? "gris" : "cyan"]]), ["ANNULER", null, "gris"]], { valeur: defaut });
  }
  function tester() { if (!cassable(niv.pattern)) { bulle("Ajoute au moins une brique cassable"); return; } garderBrouillon(); jouerPerso(JSON.parse(JSON.stringify({ ...aGarder(niv), name: niv.name || "TEST" })), true); }

  $("edTaille").onclick = () => { Son.jouer("clic"); changerTaille(); }; $("edBoss").onclick = () => { Son.jouer("clic"); reglerBoss(); };
  $("edVider").onclick = () => dialogue("Tout effacer ?", "La grille sera entièrement vidée.", [["EFFACER", () => { niv.pattern = niv.pattern.map(l => ".".repeat(l.length)); delete niv.colors; if (index === null) Son.ecrire("bz_brouillon", ""); tracer(); }, "rose"], ["ANNULER", null, "gris"]]);
  $("edSauver").onclick = sauver; $("edTester").onclick = tester;
  $("edRetour").onclick = () => {
    Son.jouer("clic"); const sortir = () => { garderBrouillon(); if (index !== null) ecranNiveaux(); else versMenu(); };
    if (index !== null && copie() !== sauve) dialogue("Quitter sans enregistrer ?", "Tes modifications de ce niveau seront perdues.", [["QUITTER", sortir, "rose"], ["RESTER", null, "gris"]]); else sortir();
  };
  $("btnImporter").onclick = () => { Son.jouer("clic"); importer(); }; $("btnCreer").onclick = () => { Son.jouer("clic"); ouvrir(); };
  return { ouvrir, listerPerso, redimensionner, garderBrouillon, coder, decoder, assainir, liste };
})();
