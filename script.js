// =====================================================================
//  MOTEUR : grille d'images qui tournent, tirage au hasard, clics.
//  Normalement tu n'as pas besoin de modifier ce fichier.
// =====================================================================

const COLS = CONFIG.grille.colonnes, ROWS = CONFIG.grille.lignes;
const PETITE_ECHELLE = 0.5;       // taille des "petites" par rapport aux "grandes"

const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const BASE = calme ? 0 : 22;      // vitesse de rotation au repos (degrés par seconde)
const BOOST = calme ? 1 : 16;     // multiplicateur quand le doigt ou la souris passe dessus
const EASE_UP = 14, EASE_DOWN = 1.2;
const CLICK_HOLD = 4000;          // durée de la rotation rapide après un clic (ms)
const CLICK_SPEED = calme ? 0 : 900;

const box = document.getElementById("cats");
const persos = new Map(CONFIG.personnages.map(p => [p.id, p]));
const items = [];
let timerTirage = null;

// ---------- Tirage au hasard ----------
function choisir(taille, exclu) {
  let pool = CONFIG.personnages.filter(p => (p.taille || "grande") === taille && (p.poids ?? 1) > 0);
  const autres = pool.filter(p => p !== exclu);
  if (autres.length) pool = autres;
  if (!pool.length) return null;
  let r = Math.random() * pool.reduce((s, p) => s + (p.poids ?? 1), 0);
  for (const p of pool) {
    r -= p.poids ?? 1;
    if (r <= 0) return p;
  }
  return pool[pool.length - 1];
}

// "ref" = id d'un personnage, sinon nom de fichier image sans effet
function resoudre(ref, taille) {
  return persos.get(ref) || { id: "_" + ref, img: ref, secours: "✨", taille, poids: 0, effets: [] };
}

// ---------- Cases ----------
function habiller(item, perso) {
  item.perso = perso;
  item.el.textContent = "";
  item.el.style.display = perso ? "" : "none";
  if (!perso) return;
  const img = new Image();
  img.alt = "";
  img.draggable = false;
  img.addEventListener("error", () => {
    const s = document.createElement("span");
    s.className = "emoji";
    s.textContent = perso.secours || "❔";
    img.replaceWith(s);
  });
  img.src = perso.img;
  item.el.appendChild(img);
}

function creerCase(taille, col, row) {
  const el = document.createElement("div");
  el.className = "tete";
  const dir = Math.random() < 0.5 ? -1 : 1;
  const item = {
    taille, col, row, el,
    perso: null, attente: null,
    angle: Math.random() * 360,
    base: BASE * dir, speed: BASE * dir,
    kickUntil: 0, scale: 0, cible: 1,
    depart: performance.now() + Math.random() * 700,
    fige: false, occupe: false, actif: false, niv: 0, accel: 1,
    nettoyages: [], origine: null, audio: null,
    cx: 0, cy: 0, size: 0,
  };
  el.addEventListener("click", () => cliquer(item));
  box.appendChild(el);
  items.push(item);
  return item;
}

for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) creerCase("grande", c, r);
for (let r = 1; r < ROWS; r++) for (let c = 1; c < COLS; c++) creerCase("petite", c, r);

function layout() {
  const W = innerWidth, H = innerHeight;
  const grande = Math.min(W / 6, H / 4) * 0.7;
  items.forEach(it => {
    const petite = it.taille === "petite";
    const size = petite ? grande * PETITE_ECHELLE : grande;
    const cx = (petite ? it.col : it.col + 0.5) * (W / COLS);
    const cy = (petite ? it.row : it.row + 0.5) * (H / ROWS);
    it.el.style.width = it.el.style.height = size + "px";
    it.el.style.fontSize = size * 0.8 + "px";
    it.el.style.left = (cx - size / 2) + "px";
    it.el.style.top = (cy - size / 2) + "px";
    it.cx = cx; it.cy = cy; it.size = size;
  });
}

// ---------- Actions ----------
function devenir(item, ref) {
  item.fige = true;
  item.cible = 0;                              // la case rétrécit...
  item.attente = { perso: resoudre(ref, item.taille) }; // ...change d'image, puis regrandit
}

// Arrête tout ce que l'image a lancé (son, pluie, vidéo...) et la remet comme avant
function arreter(item) {
  item.nettoyages.forEach(f => f());
  item.nettoyages = [];
  const retour = item.origine;
  item.actif = item.occupe = item.fige = false;
  item.niv = 0; item.accel = 1; item.audio = null; item.origine = null;
  item.el.classList.remove("rouge");
  if (retour) { item.cible = 0; item.attente = { perso: retour }; }
}

function cliquer(item) {
  const p = item.perso;
  if (!p || item.attente || item.occupe) return;
  item.kickUntil = performance.now() + CLICK_HOLD;
  if (!p.effets || !p.effets.length) return;
  if (!item.actif) { item.actif = true; item.origine = p; item.fige = true; }
  const ctx = {
    item,
    niv: item.niv,
    devenir: ref => devenir(item, ref),
    centre: () => ({ x: item.cx, y: item.cy, taille: item.size }),
    nettoyer: fn => item.nettoyages.push(fn),
    arreter: () => arreter(item),
    changerImage: (src, secours) => item.el.replaceChildren(visuel(src, secours)),
  };
  p.effets.forEach(e => {
    const f = EFFETS[e.type];
    if (f) f(e, ctx);
    else console.warn("Effet inconnu :", e.type);
  });
  item.niv++;
}

// Une image au hasard (pas encore cliquée) est remplacée par une autre
function tirage() {
  const now = performance.now();
  const dispo = items.filter(it =>
    it.perso && !it.fige && !it.attente && !it.occupe && now > it.kickUntil && now > it.depart + 800
  );
  if (!dispo.length) return;
  const it = dispo[Math.floor(Math.random() * dispo.length)];
  const nouveau = choisir(it.taille, it.perso);
  if (!nouveau || nouveau === it.perso) return;
  it.cible = 0;
  it.attente = { perso: nouveau };
}

function remplir() {
  const now = performance.now();
  items.forEach(it => {
    it.fige = it.occupe = it.actif = false;
    it.niv = 0; it.accel = 1; it.audio = null; it.origine = null;
    it.el.classList.remove("rouge");
    it.attente = null;
    it.kickUntil = 0;
    it.scale = 0;
    it.cible = 1;
    it.depart = now + Math.random() * 700;
    habiller(it, choisir(it.taille));
  });
}

function reinitialiser() {
  items.forEach(it => { it.nettoyages.forEach(f => f()); it.nettoyages = []; });
  remplir();
}

// ---------- Boucle d'animation ----------
let mx = -1e9, my = -1e9;
window.addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; });
window.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") mx = my = -1e9; });
window.addEventListener("pointercancel", () => { mx = my = -1e9; });
document.addEventListener("mouseleave", () => { mx = my = -1e9; });
window.addEventListener("resize", layout);

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  items.forEach(it => {
    // rotation : plus rapide au survol, très rapide juste après un clic
    const r = it.size * 0.75;
    const dx = mx - it.cx, dy = my - it.cy;
    const survol = dx * dx + dy * dy < r * r;
    const sign = it.base < 0 ? -1 : 1;
    let vise = (survol ? it.base * BOOST : it.base) * it.accel;
    let ease = survol ? EASE_UP : EASE_DOWN;
    if (now < it.kickUntil) { vise = sign * CLICK_SPEED; ease = 3; }
    it.speed += (vise - it.speed) * (1 - Math.exp(-ease * dt));
    it.angle += it.speed * dt;

    // apparition / disparition
    const cible = now < it.depart ? 0 : it.cible;
    it.scale += (cible - it.scale) * (1 - Math.exp(-7 * dt));
    if (it.attente && it.scale < 0.04) {
      habiller(it, it.attente.perso);
      it.attente = null;
      it.cible = 1;
    }
    it.el.style.transform = `rotate(${it.angle.toFixed(2)}deg) scale(${it.scale.toFixed(3)})`;
  });
  requestAnimationFrame(frame);
}

// ---------- Démarrage ----------
document.getElementById("accueil-titre").textContent = CONFIG.accueil.titre;
document.getElementById("accueil-texte").textContent = CONFIG.accueil.texte;
document.getElementById("btn-lancer").textContent = CONFIG.accueil.bouton;
document.getElementById("titre").textContent = CONFIG.titreScene;

document.getElementById("btn-lancer").addEventListener("click", () => {
  document.getElementById("accueil").hidden = true;
  document.getElementById("scene").hidden = false;
  layout();
  remplir();
  last = performance.now();
  requestAnimationFrame(frame);
  if (CONFIG.apparitionAleatoire.actif) {
    timerTirage = setInterval(tirage, CONFIG.apparitionAleatoire.toutesLesMs);
  }
});

document.getElementById("reset").addEventListener("click", reinitialiser);
