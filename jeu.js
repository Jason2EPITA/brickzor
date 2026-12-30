// Le jour de la sortie : colle ici le lien App Store, les boutons s'activent.
const APP_STORE = "";
if (APP_STORE) for (const b of document.querySelectorAll("[data-store]")) {
  b.href = APP_STORE;
  b.textContent = "Télécharger sur l'App Store";
}

// Mini casse-brique : le hibou du jeu, en briques.
(() => {
  const cv = document.getElementById("mini"), c = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const FORME = ["XX.....XX", "XXXXXXXXX", "X..XXX..X", "X..XXX..X", "XXXX.XXXX", ".XXXXXXX.", "..XX.XX.."];
  const COUL = ["#ff2e93", "#ff2ee0", "#c92eff", "#8538ff", "#3d38ff", "#2e6bff", "#2eb8ff"];
  const BL = 66, BH = 34, PAS = 74, LIGNE = 42, X0 = (W - 9 * PAS + 8) / 2, Y0 = 70;
  const PL = 150, PY = H - 130, R = 12;
  let briques, balle, px = W / 2, cible = null, eclats = [], attente = 0;

  const mur = () => { briques = []; FORME.forEach((l, j) => [...l].forEach((v, i) => {
    if (v === "X") briques.push({ x: X0 + i * PAS, y: Y0 + j * LIGNE, c: COUL[j] }); })); };
  const servir = () => { const a = Math.random() * 0.8 - 0.4;
    balle = { x: px, y: PY - R - 2, vx: 560 * Math.sin(a), vy: -560 * Math.cos(a) }; attente = 0.6; };

  function avancer(dt) {
    // Sans joueur, la raquette suit la balle toute seule.
    const but = cible ?? balle.x + Math.sin(performance.now() / 600) * 40;
    px += (but - px) * Math.min(1, dt * (cible === null ? 9 : 24));
    px = Math.max(PL / 2, Math.min(W - PL / 2, px));
    eclats = eclats.filter(e => (e.t -= dt) > 0);
    for (const e of eclats) { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 700 * dt; }
    if (attente > 0) { attente -= dt; balle.x = px; return; }
    balle.x += balle.vx * dt; balle.y += balle.vy * dt;
    if (balle.x < R) { balle.x = R; balle.vx = Math.abs(balle.vx); }
    if (balle.x > W - R) { balle.x = W - R; balle.vx = -Math.abs(balle.vx); }
    if (balle.y < R) { balle.y = R; balle.vy = Math.abs(balle.vy); }
    if (balle.vy > 0 && balle.y > PY - R && balle.y < PY + 22 && Math.abs(balle.x - px) < PL / 2 + R) {
      const a = (balle.x - px) / (PL / 2) * 0.95;
      balle.vx = 560 * Math.sin(a); balle.vy = -560 * Math.cos(a); balle.y = PY - R;
    }
    const k = briques.findIndex(b => balle.x > b.x - R && balle.x < b.x + BL + R && balle.y > b.y - R && balle.y < b.y + BH + R);
    if (k >= 0) {
      const [b] = briques.splice(k, 1), mx = b.x + BL / 2, my = b.y + BH / 2;
      if (Math.abs(balle.x - mx) / BL > Math.abs(balle.y - my) / BH) balle.vx = Math.sign(balle.x - mx) * Math.abs(balle.vx);
      else balle.vy = Math.sign(balle.y - my || 1) * Math.abs(balle.vy);
      for (let i = 0; i < 9; i++) eclats.push({ x: mx, y: my, vx: Math.random() * 440 - 220, vy: Math.random() * -300, t: 0.5, c: b.c });
      if (!briques.length) { mur(); servir(); }
    }
    if (balle.y > H + 40) servir();
  }

  function dessiner() {
    c.clearRect(0, 0, W, H);
    c.shadowBlur = 12;
    for (const b of briques) { c.fillStyle = c.shadowColor = b.c; c.beginPath(); c.roundRect(b.x, b.y, BL, BH, 7); c.fill(); }
    c.shadowBlur = 0;
    for (const e of eclats) { c.globalAlpha = e.t * 2; c.fillStyle = e.c; c.fillRect(e.x - 4, e.y - 4, 8, 8); }
    c.globalAlpha = 1; c.shadowBlur = 22;
    c.fillStyle = c.shadowColor = "#33faeb"; c.beginPath(); c.roundRect(px - PL / 2, PY, PL, 18, 9); c.fill();
    c.fillStyle = c.shadowColor = "#fff"; c.beginPath(); c.arc(balle.x, balle.y, R, 0, 7); c.fill();
    c.shadowBlur = 0;
  }

  let visible = false, anime = !matchMedia("(prefers-reduced-motion: reduce)").matches, avant = 0, id = 0;
  function boucle(t) {
    id = 0;
    let dt = Math.min(0.033, (t - avant) / 1000 || 0); avant = t;
    avancer(dt / 2); avancer(dt / 2); dessiner(); relancer();
  }
  const relancer = () => { if (visible && anime && !id) id = requestAnimationFrame(boucle); };
  const viser = e => { const r = cv.getBoundingClientRect(); cible = (e.clientX - r.left) / r.width * W; anime = true; relancer(); };
  cv.addEventListener("pointermove", viser);
  cv.addEventListener("pointerdown", viser);
  cv.addEventListener("pointerleave", () => { cible = null; });
  cv.addEventListener("blur", () => { cible = null; });
  cv.addEventListener("keydown", e => {
    const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return;
    e.preventDefault(); cible = Math.max(0, Math.min(W, (cible ?? px) + s * 70)); anime = true; relancer();
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); }).observe(cv);
  mur(); servir(); dessiner();
})();
