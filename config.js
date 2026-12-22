// =====================================================================
//  CONFIG : le seul fichier à modifier. Une entrée dans "personnages" =
//  une image + ce qui se passe quand on clique dessus.
//
//  Réglages d'un personnage :
//   id       nom court          img      fichier image (ex. "img/RnBoi.png")
//   secours  emoji si l'image est introuvable (pratique pour tester)
//   taille   "grande" ou "petite"        poids  fréquence d'apparition (0 = jamais seul)
//   effets   liste d'effets lancés ensemble au clic. Les types :
//     son        { src, boucle }                musique (affiche le petit DJ)
//     sfx        { src }                        bruitage (pas de DJ)
//     remplacer  { par }                        l'image devient un autre id / fichier
//     pluie      { textes:[...] | img:[...], duree }
//     montee     { son, images:[...], accel, vitesseSon }   (la tête change, accélère, rougit)
//     explosion  { stickers:[...], nombre }
//     bouquet    { contenant, elements:[...], x, son }      (bouquet, salade de fruits...)
//     video      { src | youtube:"ID", plein, cadre:"daft" }
//     fond       { fonds:[...] }                fond d'écran qui change à chaque clic
//     gifs       { src:[...], nombre }
//     outil      { outil:"ascii" | "teinte" }
//
//  Cliquer sur l'image de départ (ou sur celle qui l'a remplacée) arrête l'effet.
// =====================================================================
const CONFIG = {
  accueil: { titre: "Coucou mon mimichatarcenciel🌈😽", texte: "for u", bouton: "Let's gow" },
  titreScene: "NINI",
  dj: { img: "./assets/stickers/DJMiffy.png" },
  grille: { colonnes: 7, lignes: 5 },
  apparitionAleatoire: { actif: true, toutesLesMs: 2500 },

  personnages: [
    // 1. RnBoi : musique + pluie de "67" et "tasty crousty"
    { id: "rnboi", img: "./assets/stickers/orchid.png", secours: "🎤", taille: "grande",
      effets: [
        { type: "son", src: "./assets/musique/MonBebe.mp3" },
        { type: "pluie", textes: ["67", "tasty crousty"], img: ["./assets/stickers/tasty.png", "./assets/stickers/crousty.png", "./assets/stickers/6.png"], duree: 8000 },
      ] },

    // 2. Many : à chaque clic change de tête, tourne et accélère, rouge à la fin
    { id: "many", img: "./assets/stickers/Cat.png", secours: "😀", taille: "grande", fois: 4,
      effets: [
        { type: "montee", son: "./assets/musique/sakafet.mp3", 
          images: ["./assets/stickers/Cat1.png", 
          "./assets/stickers/Cat2.png", 
          "./assets/stickers/Cat3.png", 
          "./assets/stickers/Cat4.png"], secours: "😡", accel: 1.2, vitesseSon: 0.2 },
      ] },

    // 3. Stickers coeur : explosion de stickers qui restent en bas de l'écran
    { id: "coeur", img: "./assets/stickers/💋.png", secours: "💗", taille: "petite",
      effets: [
        { type: "sfx", src: "./assets/musique/explosion.mp3" },
        { type: "explosion", stickers: ["💗", "🌹", "💖", "🎀", "🌸", "💕"], nombre: 45 },
      ] },

    // 4. Fleur : un bouquet vide, une fleur de plus (et un miaou) à chaque clic
    { id: "fleur", img: "./assets/stickers/Fleur.png", secours: "🌷", taille: "petite", fois: 999,
      effets: [
        { type: "bouquet", contenant: "./assets/stickers/BouquetVide.png", secoursContenant: "🏺", elements: ["🌷", "🌹", "🌸", "🌼", "🌻"], x: 25, son: ["./assets/musique/miaou1.mp3", "./assets/musique/miaou2.mp3"] },
      ] },

    // 5. Ventilo : son de ventilo + l'image devient ChatVentilo
    { id: "ventilo", img: "./assets/stickers/Ventilo.png", secours: "🌀", taille: "petite",
      effets: [
        { type: "son", src: "./assets/musique/ventilo.mp3", boucle: true },
        { type: "remplacer", par: "chatventilo" },
      ] },
    { id: "chatventilo", img: "./assets/stickers/ChatVentilo.png", secours: "🐱", taille: "petite", poids: 0, effets: [] },

    // 6. Salade de fruits : pareil que la fleur
    { id: "salade", img: "./assets/stickers/Capi.png", secours: "🍓", taille: "petite", fois: 6,
      effets: [
        { type: "bouquet", contenant: "./assets/stickers/Bol.png", secoursContenant: "🥣", elements: ["🍓", "🍌", "🍊", "🍇", "🍍", "🍒"], x: 75, son: ["./assets/musique/miaou1.mp3", "./assets/musique/miaou2.mp3"] },
      ] },

    // 7. Lit : vidéo de maths en plein écran
    { id: "lit", img: "./assets/stickers/photo/ManyBlaze.heic", secours: "🛏️", taille: "petite",
      effets: [{ type: "video", src: "./assets/video/UnintentionalFrenchASMR👨🏻‍🏫5,5hrsMATHCLASSCompilation.mp4", plein: true }] },

    // 8. Meme Daft Punk : vidéo au milieu avec un cadre Daft Punk
    { id: "daft", img: "./assets/stickers/shoeIgnoble.png", secours: "🤖", taille: "grande",
      effets: [{ type: "video", src: "./assets/video/Interstella5555-TheStoryoftheSecretStarSystem.mp4", cadre: "daft" }] },   // ou youtube: "ID_DE_LA_VIDEO"

    // 9. ASCII art : page où elle importe une image
    { id: "ascii", img: "./assets/stickers/Ascii.png", secours: "🔡", taille: "petite",
      effets: [{ type: "outil", outil: "ascii" }] },

    // 10. Logo couleur : page où elle importe un logo et choisit une couleur
    { id: "logo", img: "./assets/stickers/ManyBonnet1.png", secours: "🎨", taille: "petite",
      effets: [{ type: "outil", outil: "teinte" }] },

    // 11. PNL : musique, et le fond d'écran change à chaque clic
    { id: "pnl", img: "./assets/stickers/LuvCat.png", secours: "🌫️", taille: "grande", fois: 4,
      effets: [
        { type: "son", src: "./assets/musique/Bene.mp3" },
        { type: "fond", fonds: ["./assets/photo/bbMignon.JPG", "./assets/photo/LuvBurrito.jpeg", "./assets/photo/LuvStars.jpeg", "./assets/photo/LuvChacou.jpeg"] },
      ] },

    // 12. Jul : musique + petits gifs sur l'écran
    { id: "jul", img: "./assets/stickers/racoon.png", secours: "🧢", taille: "grande",
      effets: [
        { type: "son", src: "./assets/musique/Drolededame.mp3" },
        { type: "gifs", src: ["./assets/stickers/gif/scubaa.gif", "./assets/stickers/gif/joy.gif", "./assets/stickers/gif/om-marseille.gif"], nombre: 70, taille: 300 },
      ] },

    // 13. Strokes : juste un son
    { id: "strokes", img: "./assets/stickers/catbou.png", secours: "🎸", taille: "petite",
      effets: [{ type: "son", src: "./assets/musique/selfless.mp3" }] },
  ],
};
