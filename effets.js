// =====================================================================
//  EFFETS : ce que peut faire un clic. Pour en inventer un, ajoute une
//  fonction dans EFFETS (même nom que le "type" écrit dans config.js).
//  ctx : { item, niv, centre(), devenir(ref), changerImage(src), arreter(),
//          nettoyer(fn) }   <- nettoyer(fn) : fn sera appelée quand on arrête l'effet
// =====================================================================

const alea = (a, b) => a + Math.random() * (b - a);
const choix = x => (Array.isArray(x) ? x[Math.floor(Math.random() * x.length)] : x);
const estImage = s => /\.(png|jpe?g|gif|webp|svg)$/i.test(s);

// Image avec un emoji de secours si le fichier est introuvable
function visuel(src, secours) {
  const img = new Image();
  img.alt = ""; img.draggable = false;
  img.addEventListener("error", () => {
    const s = document.createElement("span");
    s.className = "emoji"; s.textContent = secours || "❔";
    img.replaceWith(s);
  });
  img.src = src;
  return img;
}

// Sticker : image si c'est un fichier, sinon texte / emoji
function sticker(contenu, taille) {
  const d = document.createElement("div");
  d.className = "sticker";
  d.style.width = d.style.height = taille + "px";
  d.style.fontSize = taille * 0.8 + "px";
  if (estImage(contenu)) d.appendChild(visuel(contenu, "💖"));
  else d.textContent = contenu;
  return d;
}

// ---------- Petit DJ (musiques seulement) ----------
let zik = null;
const djBtn = document.getElementById("dj-btn");
djBtn.addEventListener("click", () => {
  if (!zik) return;
  if (zik.paused) { zik.play(); djBtn.textContent = "⏸"; } else { zik.pause(); djBtn.textContent = "▶"; }
});

const EFFETS = {

  // Musique (affiche le petit DJ) : { type:"son", src, boucle? }
  son(e, ctx) {
    const it = ctx.item;
    if (it.audio) return it.audio;                 // déjà lancée : on ne relance pas
    if (zik) zik.pause();
    const a = new Audio(choix(e.src));
    a.loop = !!e.boucle;
    a.play().catch(() => console.warn("Audio introuvable :", e.src));
    it.audio = zik = a;
    const img = document.getElementById("dj-img");
    if (!img.firstChild) img.appendChild(visuel(CONFIG.dj.img, "🎧"));
    document.getElementById("dj").hidden = false;
    djBtn.textContent = "⏸";
    ctx.nettoyer(() => {
      a.pause();
      if (zik === a) { zik = null; document.getElementById("dj").hidden = true; }
    });
    return a;
  },

  // Bruitage court, sans DJ : { type:"sfx", src (ou liste), volume? }
  sfx(e) {
    const a = new Audio(choix(e.src));
    if (e.volume != null) a.volume = e.volume;
    a.play().catch(() => console.warn("Audio introuvable :", e.src));
  },

  // Remplace l'image cliquée : { type:"remplacer", par:"id ou fichier" }
  remplacer(e, ctx) { ctx.devenir(e.par); },

  // Pluie de textes / images : { type:"pluie", textes:["67"], img?, duree?, pas? }
  pluie(e, ctx) {
    const fin = performance.now() + (e.duree ?? 5000);
    const nodes = [];
    const t = setInterval(() => {
      if (performance.now() > fin) { clearInterval(t); return; }
      const taille = alea(e.tailleMin ?? 90, e.tailleMax ?? 120);
      const el = document.createElement("div");
      el.className = "goutte";
      el.style.fontSize = taille + "px";
      el.style.left = alea(0, Math.max(0, innerWidth - taille * 4)) + "px";
      if (e.img) { const im = visuel(choix(e.img), "💧"); im.style.width = taille + "px"; el.appendChild(im); }
      else el.textContent = choix(e.textes || ["67"]);
      document.body.appendChild(el);
      nodes.push(el);
      el.animate(
        [{ transform: `translateY(${-taille * 2}px) rotate(0deg)` },
         { transform: `translateY(${innerHeight + taille * 2}px) rotate(${alea(-360, 360)}deg)` }],
        { duration: alea(1800, 3200), easing: "linear" }
      ).onfinish = () => el.remove();
    }, e.pas ?? 90);
    ctx.nettoyer(() => { clearInterval(t); nodes.forEach(n => n.remove()); });
  },

  // Change de tête à chaque clic, accélère rotation + son, rouge à la fin
  // { type:"montee", son, images:[...], secours?, accel?, vitesseSon? }
  montee(e, ctx) {
    const it = ctx.item, k = ctx.niv, n = e.images.length;
    ctx.changerImage(e.images[Math.min(k, n - 1)], e.secours);
    it.accel = 1 + (k + 1) * (e.accel ?? 1);
    const a = EFFETS.son({ src: e.son, boucle: true }, ctx);
    a.preservesPitch = false;
    a.playbackRate = 1 + (k + 1) * (e.vitesseSon ?? 0.2);
    if (k >= n - 1) it.el.classList.add("rouge");
  },

  // Explosion de stickers qui retombent et restent en bas de l'écran
  // { type:"explosion", stickers:["💗","🌹"], nombre? }
  explosion(e, ctx) {
    const W = innerWidth, H = innerHeight, o = ctx.centre(), ps = [];
    for (let i = 0; i < (e.nombre ?? 45); i++) {
      const t = alea(36, 66), el = sticker(choix(e.stickers), t);
      el.classList.add("vole");
      document.body.appendChild(el);
      ps.push({ el, t, x: o.x, y: o.y, vx: alea(-12, 12), vy: alea(-22, -6), r: alea(0, 360), vr: alea(-12, 12), sol: H - t / 2 - alea(0, t * 0.9) });
    }
    let id, last = performance.now();
    const boucle = now => {
      const k = Math.min((now - last) / 16.7, 3); last = now;
      ps.forEach(p => {
        p.vy += 0.7 * k; p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k;
        if (p.x < p.t / 2 || p.x > W - p.t / 2) { p.vx *= -0.6; p.x = Math.min(Math.max(p.x, p.t / 2), W - p.t / 2); }
        if (p.y > p.sol) { p.y = p.sol; p.vy *= -0.45; p.vx *= 0.85; p.vr *= 0.8; if (Math.abs(p.vy) < 1.5) p.vy = 0; }
        p.el.style.transform = `translate(${p.x - p.t / 2}px, ${p.y - p.t / 2}px) rotate(${p.r}deg)`;
      });
      id = requestAnimationFrame(boucle);
    };
    id = requestAnimationFrame(boucle);
    ctx.nettoyer(() => { cancelAnimationFrame(id); ps.forEach(p => p.el.remove()); });
  },

  // Un contenant vide (bouquet, bol...) qui se remplit à chaque clic
  // { type:"bouquet", contenant, secoursContenant?, elements:[...], x?, taille?, son? }
  // Taper sur le contenant le fait disparaître.
  bouquet(e, ctx) {
    const it = ctx.item;
    if (!it.cont) {
      const c = document.createElement("div");
      c.className = "contenant";
      c.style.left = (e.x ?? 50) + "%";
      c.appendChild(visuel(e.contenant, e.secoursContenant || "🏺"));
      c.addEventListener("click", () => ctx.arreter());
      document.body.appendChild(c);
      it.cont = c;
      ctx.nettoyer(() => { c.remove(); it.cont = null; });
    }
    const f = sticker(choix(e.elements), e.taille ?? 64);
    f.classList.add("ajout");
    f.style.left = alea(15, 65) + "%";
    f.style.top = alea(-8, 35) + "%";
    it.cont.appendChild(f);
    f.animate([{ transform: "scale(0)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 300 });
    if (e.son) EFFETS.sfx({ src: e.son });
  },

  // Vidéo : { type:"video", src | youtube:"ID", plein?, cadre?:"daft" }
  video(e, ctx) {
    const w = document.createElement("div");
    w.className = "video" + (e.plein ? " plein" : "") + (e.cadre ? " cadre-" + e.cadre : "");
    const m = e.youtube
      ? Object.assign(document.createElement("iframe"), { src: `https://www.youtube-nocookie.com/embed/${e.youtube}?autoplay=1&rel=0`, allow: "autoplay; encrypted-media; fullscreen", allowFullscreen: true })
      : Object.assign(document.createElement("video"), { src: e.src, autoplay: true, controls: true, playsInline: true });
    const x = document.createElement("button");
    x.className = "croix"; x.textContent = "✕"; x.onclick = () => ctx.arreter();
    w.append(m, x);
    document.body.appendChild(w);
    ctx.nettoyer(() => w.remove());
  },

  // Change le fond d'écran à chaque clic : { type:"fond", fonds:["img/a.jpg", "#111", "linear-gradient(...)"] }
  fond(e, ctx) {
    const b = document.body;
    if (!ctx.item.fondAvant) {
      const avant = b.style.cssText;
      ctx.item.fondAvant = true;
      ctx.nettoyer(() => { b.style.cssText = avant; ctx.item.fondAvant = false; });
    }
    const f = e.fonds[ctx.niv % e.fonds.length];
    b.style.background = estImage(f) ? `#222 url("${f}") center / cover no-repeat` : f;
  },

  // Petits gifs posés au hasard sur l'écran : { type:"gifs", src:[...], nombre?, taille? }
  gifs(e, ctx) {
    let i = 0;
    const t = setInterval(() => {
      if (i++ >= (e.nombre ?? 10)) { clearInterval(t); return; }
      const tl = e.taille ?? 90, g = document.createElement("div");
      g.className = "gif";
      g.style.cssText = `left:${alea(0, 88)}%;top:${alea(8, 85)}%;width:${tl}px;height:${tl}px;font-size:${tl * 0.8}px`;
      g.appendChild(visuel(choix(e.src), "👾"));
      document.body.appendChild(g);
      g.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 250 });
      ctx.nettoyer(() => g.remove());
    }, e.pas ?? 250);
    ctx.nettoyer(() => clearInterval(t));
  },

  // Page-outil où on importe une image : { type:"outil", outil:"ascii" | "teinte" }
  outil(e, ctx) {
    const ascii = e.outil === "ascii";
    const p = document.createElement("div");
    p.className = "page-outil";
    p.innerHTML = `<button class="croix">✕</button><h2>${ascii ? "Image → ASCII" : "Teinte ton logo"}</h2>
      <label class="fichier">Choisir une image<input type="file" accept="image/*" hidden></label>
      <div class="barre"></div><div class="rendu" hidden></div>`;
    document.body.appendChild(p);
    p.querySelector(".croix").onclick = () => ctx.arreter();
    ctx.nettoyer(() => p.remove());
    const barre = p.querySelector(".barre"), rendu = p.querySelector(".rendu");
    p.querySelector("input").onchange = ev => {
      const f = ev.target.files[0];
      if (!f) return;
      const img = new Image();
      img.onload = () => { rendu.hidden = false; (ascii ? versAscii : versTeinte)(img, barre, rendu); };
      img.src = URL.createObjectURL(f);
    };
  },
};

function versAscii(img, barre, rendu) {
  const pre = document.createElement("pre");
  rendu.replaceChildren(pre);
  const rampe = "@%#*+=-:. "; // foncé -> clair
  const dessiner = cols => {
    const rows = Math.round(cols * img.height / img.width * 0.5);
    const c = document.createElement("canvas");
    c.width = cols; c.height = rows;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, cols, rows);
    const d = g.getImageData(0, 0, cols, rows).data;
    let s = "";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        s += d[i + 3] < 30 ? " " : rampe[Math.floor(l * (rampe.length - 1))];
      }
      s += "\n";
    }
    pre.textContent = s;
    pre.style.fontSize = Math.max(4, Math.min(12, innerWidth * 0.85 / cols / 0.6)) + "px";
  };
  barre.innerHTML = `<input type="range" min="40" max="200" value="100"><button>Copier</button>`;
  const r = barre.querySelector("input");
  r.oninput = () => dessiner(+r.value);
  barre.querySelector("button").onclick = () => navigator.clipboard.writeText(pre.textContent);
  dessiner(100);
}

function versTeinte(img, barre, rendu) {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  rendu.replaceChildren(c);
  const g = c.getContext("2d");
  const appliquer = col => {
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0);
    if (col) {
      g.globalCompositeOperation = "color"; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "destination-in"; g.drawImage(img, 0, 0); // garde la transparence
      g.globalCompositeOperation = "source-over";
    }
  };
  const couleurs = { Original: null, Vert: "#2ee86b", Rose: "#ff4fa3", Bleu: "#3d8bff", Violet: "#9b5cff", Orange: "#ff9a2e", Rouge: "#ff2d2d" };
  barre.innerHTML = "";
  Object.entries(couleurs).forEach(([nom, col]) => {
    const b = document.createElement("button");
    b.textContent = nom;
    if (col) b.style.background = col;
    b.onclick = () => appliquer(col);
    barre.appendChild(b);
  });
  const dl = document.createElement("button");
  dl.textContent = "Télécharger";
  dl.onclick = () => { const a = document.createElement("a"); a.download = "logo.png"; a.href = c.toDataURL("image/png"); a.click(); };
  barre.appendChild(dl);
  appliquer(null);
}
