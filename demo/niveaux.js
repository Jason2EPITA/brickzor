// Les niveaux de Brickzor web. Chaque bonus et chaque piège est placé exprès : rien ne tombe au hasard.
// .=vide X=brique 1-8=couleur O=blindée M=métal @=alien  trésors : P=raquette+ V=vie U=multi-balle L=balle lente  pièges : R=raquette- F=balle rapide
"use strict";
const NIVEAUX = [
  // 1. Casser : un petit bloc plein, large, sans piège ni métal ; un seul alien lent au milieu. Trois rangées seulement, pour qu'un débutant le finisse.
  //    Bonus : P au milieu de la rangée du bas : la première brique touchée ou presque, pour apprendre qu'une brique à symbole donne un bonus.
  { nom: "Le Bloc", pvAlien: 2, vitesse: 590, tir: 1.9, patrouille: 50, vTir: 290, gros: false, boss: null,
    grille: [
      ".XXXXX.",
      "XXX@XXX",
      ".XXPXX."] },
  // 2. Viser : la pointe se prend en envoyant la balle le long d'un flanc pour qu'elle retombe par le dessus.
  //    Bonus : U à la pointe : récompense du premier tir visé (par le flanc), ou de la percée complète ; présente le multi-balle.
  { nom: "La Pyramide", pvAlien: 2, vitesse: 598, tir: 1.8, patrouille: 54, vTir: 296, gros: false, boss: null,
    grille: [
      "....U....",
      "...XXX...",
      "..XXXXX..",
      ".XXX@XXX.",
      "XXXXXXXXX"] },
  // 3. Blindées : un noyau à deux coups au cœur du losange, il faut insister au même endroit.
  //    Bonus : L enfermée dans l'anneau blindé : on ne l'obtient qu'après avoir percé le blindage ; présente la balle lente.
  { nom: "Le Losange", pvAlien: 3, vitesse: 606, tir: 1.75, patrouille: 58, vTir: 304, gros: false, boss: null,
    grille: [
      "...@...",
      "..XXX..",
      ".XOOOX.",
      "XXOLOXX",
      ".XOOOX.",
      "..XXX..",
      "...X..."] },
  // 4. Premier métal : la pointe du cœur est indestructible et renvoie les tirs plein centre ; on attaque par les flancs.
  //    Bonus : V juste au-dessus de la pointe métal, sous trois blindées : la vie est dans le cœur, protégée de tous les tirs directs (1re vie de la campagne).
  { nom: "Le Cœur", pvAlien: 3, vitesse: 614, tir: 1.7, patrouille: 62, vTir: 312, gros: false, boss: null,
    grille: [
      ".XX.XX.",
      "X@XXX@X",
      "XXXXXXX",
      ".XOOOX.",
      "..XVX..",
      "...M..."] },
  // 5. Le métal fait écran : le bec en métal coupe la colonne centrale, les deux aliens sont les pupilles au fond des yeux. Une seule blindée, au menton.
  //    Bonus : P sur le front, pile au-dessus du bec métal : impossible par un tir droit, il faut passer par un œil ou par le dessus entre les oreilles ; arrive quand les deux aliens sont lâchés.
  { nom: "Le Hibou", pvAlien: 3, vitesse: 622, tir: 1.65, patrouille: 66, vTir: 320, gros: false, boss: null,
    grille: [
      "XX.....XX",
      "XXXXPXXXX",
      "X@.XMX.@X",
      "X..XMX..X",
      "XXXX.XXXX",
      ".XXXOXXX.",
      "..XX.XX.."] },
  // 6. Couloirs : deux murs de métal découpent trois couloirs ouverts en bas ; la balle reste dans celui où elle entre. Pas de blindée : le métal suffit.
  //    Bonus : U au milieu du couloir central (trois balles pour trois couloirs) ; R, premier piège du jeu, posé à l'entrée de ce même couloir : on peut le contourner par ses deux cases vides, ou le casser et esquiver la capsule.
  { nom: "Les Couloirs", pvAlien: 3, vitesse: 626, tir: 1.6, patrouille: 70, vTir: 328, gros: false, boss: null,
    grille: [
      "XXXXXXXXX",
      "X@MXXXM@X",
      "XXMXUXMXX",
      "XXMXXXMXX",
      "XXM.R.MXX"] },
  // 7. Poche derrière du métal : la moitié basse du losange est une cuvette de métal, avec une seule case d'entrée à la pointe ; sinon il faut vider le haut et entrer par le dessus. Deux aliens seulement (un en haut, un dans la cuvette) et pas encore de gros tir : la difficulté est la poche, pas le feu ennemi.
  //    Bonus : L au fond de la poche, dans l'axe de l'entrée : un tir vertical précis par la pointe la décroche et ralentit la balle pour finir la cuvette.
  { nom: "Le Grand Losange", pvAlien: 3, vitesse: 640, tir: 1.42, patrouille: 76, vTir: 338, gros: false, boss: null,
    grille: [
      "....X....",
      "...X@X...",
      "..XXXXX..",
      ".XXXXXXX.",
      "MX@OLOXXM",
      ".MXXXXXM.",
      "..MM.MM.."] },
  // 8. Entrée unique : un fort aux murs et au sol de métal, une porte de deux cases en bas ; l'autre route, lente, est le toit blindé pris par le dessus via les deux couloirs de côté. Premiers gros tirs.
  //    Bonus : U et P dans la salle du fort : le multi-balle lâché dans une pièce fermée est la récompense de la porte ; P aide à reprendre les balles qui ressortent. Rien dehors.
  { nom: "Le Fort", pvAlien: 4, vitesse: 650, tir: 1.4, patrouille: 80, vTir: 346, gros: true, boss: null,
    grille: [
      ".X.X..X.X.",
      ".OOOOOOOO.",
      ".M@XXXX@M.",
      ".MXXUPXXM.",
      ".M......M.",
      ".MMM..MMM.",
      "..........",
      ".XX....XX."] },
  // 9. Par le dessus : deux coupes de métal ouvertes seulement vers le haut ; il faut monter par un des trois couloirs et laisser retomber la balle dedans. Deux aliens, posés sur le bord des coupes.
  //    Bonus : L pendue à l'entrée du couloir central : facile, elle ralentit la balle juste avant de viser les couloirs. V au fond de la coupe gauche (l'endroit le plus dur du niveau, et la vie avant le boss).
  { nom: "Les Coupes", pvAlien: 4, vitesse: 660, tir: 1.3, patrouille: 86, vTir: 356, gros: true, boss: null,
    grille: [
      "...........",
      ".X@XX.XX@X.",
      ".MXXM.MXXM.",
      ".MOOM.MOOM.",
      ".MVXM.MXXM.",
      ".MMMM.MMMM.",
      "..XX.L.XX.."] },
  // 10. Premier boss, calme : une grille légère en forme d'envahisseur, sans métal ni blindage, deux aliens dans les yeux, puis le boss.
  //    Bonus : P au centre de la tête, entourée de tous côtés : c'est une des dernières briques cassées, donc la raquette large sert à l'arrivée du boss. Rien d'autre : le boss apporte sa superbrique.
  { nom: "L'Éclaireur", pvAlien: 3, vitesse: 650, tir: 1.35, patrouille: 80, vTir: 346, gros: false, boss: {"pv": 8, "cadence": 1.7, "rage": false, "slime": false},
    grille: [
      "....X....",
      "...XXX...",
      "..XXPXX..",
      ".XX@X@XX.",
      ".XXXXXXX.",
      "...X.X...",
      "..X.X.X..",
      ".X.X.X.X."] },
  // 11. Respiration après le boss. Aliens protégés par du métal : deux casemates au pied du bloc, fermées dessus et dehors, qu'on ne touche que par dessous ou par leur face intérieure ; un parapluie de métal abrite le bloc blindé central des tirs directs.
  //    Bonus : U au cœur du bloc blindé, lui-même abrité par le parapluie : plusieurs balles multiplient les chances d'entrer dans les casemates. Un seul bonus.
  { nom: "Les Casemates", pvAlien: 3, vitesse: 664, tir: 1.35, patrouille: 88, vTir: 352, gros: true, boss: null,
    grille: [
      "...XXXXX...",
      "...XOOOX...",
      "...XOUOX...",
      "...XOOOX...",
      "MM.XXXXX.MM",
      "M@.......@M",
      "M..MMMMM..M"] },
  // 12. Pièges devant les trésors : deux coffres de métal ; la serrure de chacun est une brique piège, l'autre route est le couvercle blindé par le dessus via le couloir central. Un alien est assis sur chaque coffre : il ne se réveille que si la balle passe par le haut.
  //    Bonus : V dans le coffre de gauche derrière R, P dans celui de droite derrière F : entrer vite coûte un malus, passer par le couvercle coûte du temps et réveille l'alien. V = la vie avant le boss enragé.
  { nom: "Les Coffres", pvAlien: 4, vitesse: 676, tir: 1.15, patrouille: 94, vTir: 370, gros: true, boss: null,
    grille: [
      "...........",
      ".@.......@.",
      "MOOOM.MOOOM",
      "M.V.M.M.P.M",
      "MXXXM.MXXXM",
      "MMRMM.MMFMM",
      ".X.X.X.X.X."] },
  // 13. Boss enragé : grille courte (trois rangées), trois pointes de métal qui protègent le haut, deux aliens peu résistants et sans gros tir, puis le boss : l'effort du niveau est le combat, pas la grille.
  //    Bonus : P sous la pointe centrale : abritée du dessus par le métal, elle tombe vers la fin de la grille, juste avant le boss. Pas de vie ici, elle était au niveau 12.
  { nom: "La Couronne", pvAlien: 3, vitesse: 666, tir: 1.3, patrouille: 96, vTir: 374, gros: false, boss: {"pv": 9, "cadence": 1.7, "rage": true, "slime": false},
    grille: [
      "M...M...M",
      "XX.XPX.XX",
      "XOX@X@XOX"] },
  // 14. Le motif du créateur, recadré, sur deux étages de métal : le plancher ne laisse qu'une colonne de passage à droite, et une étagère de métal sous la barre blindée sépare la salle basse (trois aliens, petit bloc) de la salle haute (barre, colonne, un alien), qu'on n'atteint que par la droite. Plus de multi-balle : il réglait tout.
  //    Bonus : P au cœur du bloc du bas : la raquette large aide à rattraper les balles qui retombent par l'unique passage. R sur la face du bloc tournée vers l'entrée : le premier contact du bloc est souvent le piège.
  { nom: "Le Plancher", pvAlien: 5, vitesse: 694, tir: 1.05, patrouille: 102, vTir: 386, gros: true, boss: null,
    grille: [
      "XXXXXXXX...",
      "....X@XX...",
      "....XXXX...",
      "....XXXX...",
      "....XXXX...",
      "OOOOOOOO...",
      "MMMMMMMM...",
      ".@..XXX....",
      "....XPX....",
      "@.@.XXR....",
      "....XXX....",
      "MMMMMMMMMM."] },
  // 15. Tout combiner : cornes à pointe de métal avec un alien à leur base, front blindé, yeux aliens, joues et anneau de nez en métal, pièges sous les trésors.
  //    Bonus : V et U dans les naseaux, là où le créateur les avait mis : abrités par l'anneau et les joues de métal, avec R et F juste dessous. V = la vie avant le boss final.
  { nom: "Le Taureau", pvAlien: 4, vitesse: 710, tir: 0.95, patrouille: 110, vTir: 400, gros: true, boss: null,
    grille: [
      ".MM....MM.",
      ".XX....XX.",
      ".@O....O@.",
      ".OOOOOOOO.",
      "..X@XX@X..",
      "..XXXXXX..",
      "..MXVUXM..",
      "...XRFX...",
      "...XXXX...",
      "....MM...."] },
  // 16. Boss final, sans aucune brique : rage et slime, tirs les plus rapides du jeu ; seule la superbrique du boss donne le feu.
  //    Bonus : Aucun bonus placé : grille vide.
  { nom: "Boss final", pvAlien: 5, vitesse: 710, tir: 1.0, patrouille: 100, vTir: 400, gros: true, boss: {"pv": 14, "cadence": 0.9, "rage": true, "slime": true},
    grille: [] },
];

// Les formes qui défilent en Arcade.
const ARCADE = [
  ["XXXXXXX", "XXXXXXX", "XXXXXXX"],
  ["...X...", "..XXX..", ".XXXXX.", "XXXXXXX"],
  ["...X...", "..XXX..", ".XXXXX.", "XXXXXXX", ".XXXXX.", "..XXX.."],
  [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."],
  ["XX.....XX", "XXXXXXXXX", "X..XXX..X", "X..XXX..X", "XXXX.XXXX", ".XXXXXXX.", "..XX.XX.."],
  ["XXXXXXXXX", "X..X.X..X", "X.XXXXX.X", "X.XXXXX.X", "X..X.X..X", "XXXXXXXXX"],
  ["....X....", "...XXX...", "..XXXXX..", ".XXXXXXX.", "XXXXXXXXX", ".XXXXXXX.", "..XXXXX.."],
  ["X.XXXXX.X", "XXXXXXXXX", "XXX...XXX", "XXX...XXX", "XXXXXXXXX", "X.XXXXX.X"],
  ["XXXXXXXXX", "XXXXXXXXX", "XXXXXXXXX", "XXXXXXXXX", "XXXXXXXXX", "XXXXXXXXX"],
  [".XXXXXXX.", "XXXXXXXXX", "XX.XXX.XX", "XXXXXXXXX", "XXXXXXXXX", ".X.X.X.X.", "X.X.X.X.X"]
];
