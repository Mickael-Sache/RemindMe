# Étape 14 — Adaptation mobile (mobile friendly)

> **Statut** : plan **validé par l'humain** (toutes les recommandations retenues, décisions D1 à
> D17, § 9).
> Plan rédigé par `angular-planner`.
> Base : Angular 22.0, Material 22.0 (M3), app zoneless, OnPush par défaut,
> `@angular/animations` non installé. Branche : `feature/etape-14`, créée depuis `develop`
> (fusion de l'étape 13 dans `develop` faite).
> Aucune dépendance npm ajoutée au `package.json`. **Outils externes introduits (14.0)** : serveur
> MCP `@playwright/mcp` lancé par `npx` (version épinglée) et navigateur Chromium de Playwright
> (téléchargement d'environ 150 Mo dans `%LOCALAPPDATA%\ms-playwright`). Aucun changement de schéma
> Dexie, aucun changement du format d'export.

---

## 1. Objectif

Rendre le dashboard, le calendrier et les paramètres utilisables sur téléphone (360 à 430 px de
large) et sur tablette (768 à 1023 px), sans changer le rendu bureau (≥ 1024 px). Avant de toucher à
l'interface, équiper le reviewer d'une revue visuelle outillée (Playwright via MCP) et d'un jeu de
données de démonstration, puisque jsdom n'exécute pas le CSS et que l'étape est presque uniquement
du CSS. La vérification visuelle humaine reste obligatoire.

---

## 2. Découpage en sous-étapes

| Sous-étape | Contenu | Fichiers (hors specs) | Voie |
| --- | --- | --- | --- |
| **14.0 Outillage de revue visuelle** | `.mcp.json`, jeu de données `docs/fixtures/demo-backup.json`, script de date figée, outils Playwright et section « Revue visuelle » du reviewer, captures de référence « avant » | 5 | Normale allégée (§ 5.0) |
| **14.1 Socle responsive** (D7) | Breakpoints partagés (Sass), `includePaths`, hauteur `100dvh`, modales qui tiennent en largeur mobile | 6 | Normale (TS : provider de dialog) |
| **14.2 Dashboard** | Filtre de catégories avant la grille, grille, FAB au-dessus de la bottom-nav et `aria-label`, cibles tactiles | 6 | Normale (template + plusieurs composants) |
| **14.3 Calendrier** | Empilement du panneau du jour, cellules compactes | 2 | Rapide (styles seuls), **avec** reviewer et revue visuelle (D6) |
| **14.4 Paramètres** | Marges, boutons pleine largeur, titres des cartes (entrée de backlog, D12) | 7 | Normale (> 3 fichiers) |
| **14.5 Tests et validation** | Revue visuelle complète de la branche, bornes 768 / 1024, vérification humaine (dont téléphone réel), mise à jour de la roadmap | 0 (+ backlog éventuel) | Validation seule |

Chaque sous-étape (sauf 14.5) suit son propre cycle et a son propre commit. Ordre imposé :
14.0 → 14.1 → (14.2, 14.3, 14.4 dans n'importe quel ordre, l'un après l'autre) → 14.5.
14.2 à 14.4 dépendent de 14.1 (mixins de breakpoints et `includePaths`).

---

## 3. État des lieux (constats dans le code)

Largeurs de référence : téléphone 390 px (bureau du reviewer : 1440 px). Padding de
`.layout-content` : 24 px par côté, 16 px en mobile (≤ 767 px). Sidebar d'application : 220 px.

| Élément | Constat | Conséquence |
| --- | --- | --- |
| `MainLayout` (`main-layout.ts`) | `BreakpointObserver.observe('(max-width: 767px)')` : ≤ 767 px → bottom-nav, sinon sidebar (220 px) | **767 px est le breakpoint de référence**, à garder identique en CSS |
| `main-layout.scss` | `.layout-wrapper { height: 100vh }` ; défilement dans `<main class="layout-content">` (`overflow-y: auto`), pas dans le document ; mobile : `padding-bottom: 80px` | Sur mobile, `100vh` inclut la barre d'adresse : bas de page (bottom-nav) masqué → `100dvh`. Les captures « page entière » de Playwright ne voient que le viewport (§ 7) |
| `header.scss` | Breakpoints locaux 767 (padding), 600 (barre de recherche masquée), 480 (texte du logo masqué) | Conservés tels quels (le header tient déjà à 360 px : logo + 3 boutons de 48 px) |
| `bottom-nav.scss` | Hauteur 64 px, **dans le flux** (dernier enfant de `.layout-wrapper`), pas `position: fixed` | Le FAB du dashboard doit se placer au-dessus de ces 64 px |
| Dashboard (`dashboard.scss`) | `:host { padding: 1.5rem }` **en plus** du padding de `.layout-content` ; `.dashboard-layout` en ligne flex **sans media query** : `CategorySidebar` (180 px) toujours à droite | À 390 px : 390 − 2×16 − 2×24 = 310 px, dont 180 + 24 pour le filtre → **106 px** pour la grille. À 768 px : 768 − 220 − 48 − 48 − 204 = **248 px** pour une grille dont la colonne minimale est de 280 px → débordement horizontal |
| Dashboard — FAB | `.fab-container` en `position: fixed; bottom: 2rem; right: 2rem`, deux `mat-mini-fab` empilés **sans `aria-label`** | En mobile, recouvre l'onglet « Réglages » de la bottom-nav. `aria-label` ajoutés en 14.2 (D13) |
| `ActivityGrid` (`activity-grid.scss`) | Media query `max-width: 767px` → `1fr`, placée **après** `.grid--single` / `.grid--double` mais de spécificité plus faible (`.activity-grid` 0,1,0 contre `.activity-grid.grid--double` 0,2,0) | **Bug** : avec 2 catégories visibles, la grille reste à 2 colonnes en mobile ; avec 1 catégorie, `max-width: 600px` reste appliqué |
| `CategorySidebar` | Liste verticale de chips ; mode « Réorganiser » : boutons ↑ / ↓ de 24 × 24 px **empilés verticalement** ; animation d'échange en `translateY` (`_motion.scss`, `--chip-row-gap`) | Le mode réorganisation **doit rester vertical** (l'animation suppose une colonne). Cibles tactiles de 24 px empilées : zones tactiles Material de 48 px qui se chevauchent |
| `ActivityCard` (shared, dashboard + calendrier) | Pied de card : badge + bouton « Fait » (hauteur 28 px) en `space-between` sans retour à la ligne | Risque de débordement sous ~260 px de large ; 28 px ≥ 24 px (WCAG 2.5.8 AA) mais < 48 px recommandé |
| Calendrier (`calendar.scss`) | `:host { padding: 1.5rem }` ; `.calendar-layout` en ligne flex sans media query ; `DayActivitiesPanel` fixe à **320 px** ; cellules : `border-spacing: 6px`, pastille de retard à `top/right: 10px` | À 768 px : 452 − 320 − 24 = **108 px** pour le `MatCalendar` ; à 390 px : largeur négative → débordement. À 1024 px : 364 px, acceptable |
| Paramètres | `.settings-page` : `max-width: 720px`, `padding: 1.5rem 1rem` (en plus du padding du layout) ; aucune media query ; `.buttons` (Données) et `.image-actions` (Profil) en `flex-wrap` | Fonctionne déjà en grande partie ; double padding et boutons de largeurs hétérogènes en mobile |
| `src/styles.scss` | Règle globale `.settings-page .mat-mdc-card-title h2 { margin: 0; font-size: 1.17rem }` | Entrée de backlog traitée en 14.4 (D12) |
| `src/styles/_mixins.scss` | Existe, **vide** | Accueille le mixin de titre de carte |
| `angular.json` | Aucun `stylePreprocessorOptions.includePaths` ; budget `anyComponentStyle` : 4 kB (warning) / 8 kB (erreur) ; builder de test `@angular/build:unit-test` sans option de style propre | Un `@use 'styles/…'` depuis un `.scss` de composant échoue aujourd'hui → `includePaths: ["src"]` (D17). `calendar.scss` est déjà le plus gros fichier de style de composant |
| Modales | 7 appels `dialog.open(…, { data, width: '480px', ...FORM_DIALOG_ANIMATION })` (dashboard 4, calendrier 1, catégories 2), vérifiés **à l'identique** par `toHaveBeenCalledWith` dans `dashboard.spec.ts` et `calendar.spec.ts` ; `ConfirmDialog` : `width: '400px', maxWidth: '90vw'` ; `activity-dialog.scss` : `:host { min-width: 440px }` | Le `maxWidth` par défaut de Material est `80vw` (312 px à 390 px) et le `:host` impose 440 px → **la modale d'activité déborde en mobile**. Corriger par des options par défaut globales (§ 5.1) évite de toucher aux 7 appels et aux specs. Pas de plein écran ni de `touchUi` (D10) |
| `index.html` | `<meta name="viewport" content="width=device-width, initial-scale=1">` présent ; pas de `viewport-fit=cover` ; `lang="en"` | Viewport correct. Safe-area reportée à l'étape 15 (D14) ; `lang` : constat hors périmètre (§ 8) |
| `test-setup.ts` | `window.matchMedia` mocké à `matches: false` | En TestBed, `BreakpointObserver` répond toujours « bureau » : les specs mobiles doivent fournir un stub de `BreakpointObserver` |
| `StorageService.importFromJson` | Remplace toute la base puis applique le thème du profil importé ; l'import passe par `ConfirmDialog` (« Importer ») | La procédure de revue visuelle doit confirmer la modale ; le thème initial des captures est celui de la fixture |
| `backup-validator.ts` | `id`, `categoryId`, `cycleInDays` entiers > 0 ; nom de catégorie ≤ 30 ; dates `YYYY-MM-DD` ou ISO ; avatar = un seul emoji ou data-URL ; ids uniques ; chaque `categoryId` existe ; 0 ou 1 profil | Contraintes de la fixture (§ 5.0) |

---

## 4. Breakpoints retenus

| Nom (mixin) | Requête | Usage | Cohérence avec le layout |
| --- | --- | --- | --- |
| `bp.mobile` | `(max-width: 767px)` | Téléphone : bottom-nav, pas de sidebar, paddings réduits, grilles à une colonne, FAB au-dessus de la bottom-nav | **Identique** à `MainLayout` (TS) et aux media queries existantes du header, de `main-layout.scss` et d'`activity-grid.scss`. Un commentaire dans `_breakpoints.scss` et dans `main-layout.ts` (commentaire seul, code TS inchangé) relie les deux valeurs |
| `bp.compact` | `(max-width: 1023px)` | Tablette **et** téléphone : les panneaux latéraux des pages (filtre de catégories, panneau du jour) passent sous / au-dessus du contenu principal | Entre 768 et 1023 px, la sidebar de l'application (220 px) reste affichée, sans réduction en barre d'icônes (D9) : c'est elle qui rend les panneaux latéraux impossibles (§ 3). À partir de 1024 px, rendu bureau **inchangé** |
| (existants) 600 px, 480 px | header | Barre de recherche, texte du logo | Non modifiés |

Largeurs cibles : **360 px minimum** sans défaut (aucun défilement horizontal), 320 px sans casse
bloquante. Valeurs en dur dans les mixins (une media query ne peut pas lire une variable CSS).

---

## 5. Sous-étapes détaillées

### 5.0 — 14.0 Outillage de revue visuelle

**Voie** : normale allégée. Pas de nouveau planner (ce plan), angular-implementer pour les
5 fichiers, test-writer pour la spec de la fixture, reviewer **sans** revue visuelle (l'outil n'est
pas encore chargé), puis une **répétition à blanc** de la procédure de revue visuelle après
redémarrage de Claude Code, qui produit les captures de référence « avant ». La session principale
ne peut pas faire ces modifications (`.claude/agents/` et `.mcp.json` ne font pas partie de la doc
de pilotage).

**Fichiers**

| Fichier | Action |
| --- | --- |
| `E:\Dev\Projects\remindme\.mcp.json` | Créer |
| `E:\Dev\Projects\remindme\docs\fixtures\demo-backup.json` | Créer |
| `E:\Dev\Projects\remindme\docs\fixtures\freeze-date.js` | Créer (D2) |
| `E:\Dev\Projects\remindme\.claude\agents\reviewer.md` | Modifier (outils + section « Revue visuelle ») |
| `E:\Dev\Projects\remindme\.gitignore` | Modifier : ajouter `.playwright-mcp/` (captures et journaux) |
| `E:\Dev\Projects\remindme\src\app\core\services\demo-fixture.spec.ts` | Créer (test-writer) |

**Tâches ordonnées**

1. **Version de `@playwright/mcp`** (D3) : l'implementer relève la dernière version stable
   publiée, l'épingle (`@playwright/mcp@x.y.z`, jamais `@latest`) et la cite dans son résumé. Il
   vérifie avec `npx -y @playwright/mcp@x.y.z --help` (PowerShell) les noms et formats exacts des
   options `--browser`, `--isolated`, `--viewport-size`, `--output-dir` et `--init-script`. Tout
   écart avec ce plan est consigné dans « Écarts au plan ».
2. **`.mcp.json`** (racine, versionné, D4) — serveur stdio `playwright`. Sous Windows natif, `npx`
   doit passer par `cmd /c` :

   ```json
   {
     "mcpServers": {
       "playwright": {
         "type": "stdio",
         "command": "cmd",
         "args": [
           "/c", "npx", "-y", "@playwright/mcp@x.y.z",
           "--browser", "chromium",
           "--isolated",
           "--viewport-size", "1440,900",
           "--output-dir", ".playwright-mcp",
           "--init-script", "docs/fixtures/freeze-date.js"
         ]
       }
     }
   }
   ```

   - `--isolated` : profil navigateur en mémoire, base IndexedDB vide à chaque session → la fixture
     est réimportée à chaque revue. Aucun risque de toucher aux données de l'humain.
   - `--init-script` : charge `freeze-date.js` dans le seul navigateur Playwright (D2).
   - Limite assumée (D4) : `cmd /c` ne fonctionne que sous Windows natif ; à mentionner dans la
     section « Revue visuelle » de `reviewer.md`.
   - Installation de Chromium : une fois, par l'outil MCP `browser_install` ou
     `npx -y playwright@<version correspondante> install chromium` (PowerShell). Action humaine.
3. **Fixture `docs/fixtures/demo-backup.json`** — enveloppe v1 conforme à `backup-validator` :
   `format: "remindme-backup"`, `version: 1`, `exportedAt` ISO, puis :
   - **Profil** (1) : `id: 1`, nom fictif « Camille », avatar `🌿`, `theme: "light"`,
     `notificationsEnabled: false`, **`reduceMotion: true`** (les captures ne doivent pas tomber au
     milieu d'une animation d'entrée des cards ou de transition de page).
   - **Catégories** (6, `id` 1 à 6, `order` 1 à 6, couleurs de `COLOR_OPTIONS`, icônes
     d'`ICON_OPTIONS`) : Maison, Voiture, Santé, Animaux, une catégorie au nom de **30 caractères
     exactement** (troncature), et une catégorie **sans activité** (« Sport », chip estompé).
   - **Activités** (~14, `id` 1 à 14) couvrant, par rapport à la date de référence R : en retard
     (3, dont une de plusieurs semaines), dues aujourd'hui (2), dues dans 1 à 7 jours (3), plus
     tard (3), réalisée aujourd'hui (`lastMarkedDoneAt` = R, bouton « Réalisé »), un titre de
     **30 caractères**, une description. Une catégorie porte au moins 5 activités (défilement de la
     page). Une activité tombe un autre jour que R dans le mois affiché (colorisation du calendrier,
     y compris un jour à deux catégories pour le dégradé).
   - Calcul : `lastDoneAt = R − n jours`, `cycleInDays = c` → échéance dans `c − n` jours. Les
     dates sont en `YYYY-MM-DD`.
   - Fichier formaté par Prettier (LF).
4. **Date de référence figée** (D2) : R = `2026-12-14` ; `docs/fixtures/freeze-date.js`
   remplace `Date` appelé sans argument et `Date.now()` par R à 10:00 heure locale (les autres
   constructions de `Date` sont inchangées). Les captures restent stables dans le temps.
   L'application n'est pas modifiée. **Repli unique** : si la version épinglée n'offre pas
   `--init-script`, ne pas créer `freeze-date.js`, retirer l'option de `.mcp.json`, prendre R =
   date du jour de création de la fixture et documenter dans `reviewer.md` que les dates de la
   fixture sont à décaler avant chaque session de revue ; signaler ce repli en tête du résumé.
5. **`reviewer.md`** :
   - Frontmatter `tools` : ajouter `mcp__playwright__browser_navigate`, `browser_resize`,
     `browser_take_screenshot`, `browser_snapshot`, `browser_click`, `browser_file_upload`,
     `browser_wait_for`, `browser_press_key`, `browser_console_messages`, `browser_evaluate`
     (D5), `browser_close` (tous préfixés `mcp__playwright__`).
   - Contrainte « Tu ne modifies AUCUN fichier » complétée : « hors captures écrites dans
     `.playwright-mcp/` (ignoré par git) ». `browser_evaluate` est réservé aux mesures et au
     défilement : aucune modification du DOM ni des données.
   - Nouvelle section **« Revue visuelle »** (texte à rédiger par l'implementer, contenu imposé) :
     1. *Quand* : toute sous-étape qui modifie un template ou un style, **y compris en voie
        rapide pendant l'étape 14** (D6, déjà inscrit dans CLAUDE.md), et 14.5.
     2. *Prérequis* : application servie sur `http://localhost:4200` par `npx ng serve`, **lancé
        par l'humain** avant le reviewer (D1). Si la page ne répond pas : « revue visuelle non
        effectuée », signalée comme **mineur** ; l'humain décide de la suite.
     3. *Données* : `/settings` → « Importer » → `browser_file_upload` avec le chemin **absolu**
        Windows `E:\Dev\Projects\remindme\docs\fixtures\demo-backup.json` → confirmer « Importer »
        dans la modale → attendre « Données importées ».
     4. *Matrice de 12 captures* (D15 : matrice permanente inchangée) : 3 pages (`/dashboard`,
        `/calendar`, `/settings`) × 2 thèmes (clair puis sombre, bascule par le bouton du header)
        × 2 viewports (bureau 1440 × 900, mobile 390 × 844 via `browser_resize`). Nom :
        `{page}-{bureau|mobile}-{clair|sombre}.png`. Ordre : thème en boucle externe (une seule
        bascule).
     5. *Arbre d'accessibilité* : `browser_snapshot` une fois par page et par viewport (6 ; le thème
        ne change pas l'arbre).
     6. *Défilement interne* : la page défile dans `main.layout-content`, pas dans le document ;
        une capture « page entière » ne montre que le viewport. Pour une page plus haute que
        l'écran, faire défiler `main` (`browser_evaluate`) et prendre une capture complémentaire
        `{page}-{viewport}-{thème}-bas.png`.
     7. *Mesures* (`browser_evaluate`) : débordement horizontal
        (`main.scrollWidth > main.clientWidth` ou `document.documentElement.scrollWidth > innerWidth`).
     8. *Grille* : **bloquant** = défilement horizontal, contenu ou bouton recouvert (FAB,
        bottom-nav, header), cible tactile < 24 × 24 px (WCAG 2.5.8), texte coupé illisible,
        élément interactif sans nom dans l'arbre d'accessibilité, régression du rendu bureau par
        rapport aux captures « avant » ; **mineur** = cible < 48 px en mobile, alignements,
        espacements incohérents, nom accessible différent du texte visible, erreurs console,
        revue visuelle non effectuée.
     9. *Limites à rappeler dans le verdict* : pas d'émulation tactile (`browser_resize` ne change
        que la taille), animations désactivées par la fixture, date figée au 2026-12-14, la
        vérification humaine reste dans la définition de « terminé ».
     10. *Retour* : la revue visuelle tient en 4 lignes max dans le retour de 15 lignes (captures
         citées par leur nom).
6. **Répétition à blanc** (après redémarrage de Claude Code et approbation du serveur MCP par
   l'humain) : le reviewer exécute la procédure sur l'état actuel de la branche et dépose les 12
   captures de référence dans `.playwright-mcp/avant/`. Elles servent de base de non-régression
   bureau pour 14.2 à 14.4.

**Tests attendus (test-writer)** — `demo-fixture.spec.ts` :
- `parseBackup(contenu de la fixture)` renvoie `ok: true`, 1 profil, `reduceMotion: true`.
- Toutes les activités référencent une catégorie de la fixture ; au moins une catégorie sans
  activité ; noms et titres ≤ 30 caractères (mesurés trimés), au moins un à 30.
- Avec `vi.setSystemTime(R)` (2026-12-14), `ReminderService.daysUntilDue` couvre chaque état
  (< 0, 0, 1 à 7, > 7) et une activité a `isDoneToday` vrai. En cas de repli (pas de
  `--init-script`), ce test n'a pas d'objet : le test-writer le remplace par la seule
  vérification structurelle et le signale.
- Lecture du fichier : `readFileSync` (`node:fs`) ou import JSON ; si aucun des deux ne fonctionne
  sans modifier `tsconfig.spec.json`, le signaler (pas de changement de config sans accord).

**Risques**
- `.mcp.json` versionné avec `cmd /c` : ne fonctionne que sous Windows natif (limite assumée, D4).
- Le reviewer est un sous-agent : ses outils MCP ne sont disponibles qu'après redémarrage de
  Claude Code et approbation du serveur projet. Ne pas modifier `.claude/settings.json` pour
  l'approuver d'office.
- `browser_file_upload` peut être restreint aux racines du projet selon la version : le chemin de
  la fixture est dans le dépôt, ce qui doit suffire.
- `freeze-date.js` : un remplacement incomplet de `Date` peut casser les pipes de date ou le
  `MatCalendar` dans le navigateur de revue ; vérifier à la répétition à blanc que le calendrier
  s'ouvre sur décembre 2026 et que « aujourd'hui » est le 14.
- La fixture devient un 4ᵉ endroit où s'appliquent les règles de validation (formulaire, service,
  `backup-validator`) : la spec le garantit.

**Critères d'acceptation**
- [ ] `.mcp.json` valide, version de `@playwright/mcp` épinglée ; serveur `playwright` listé par
  `/mcp` après redémarrage.
- [ ] La fixture s'importe sans erreur par la section Données (vérifié à la main une fois).
- [ ] Dans le navigateur de revue, la date courante est le 2026-12-14 (ou repli signalé).
- [ ] `demo-fixture.spec.ts` vert ; `ng lint`, `ng test`, `ng build --configuration=production` OK.
- [ ] `reviewer.md` : outils ajoutés, section « Revue visuelle » complète (points 1 à 10).
- [ ] Répétition à blanc réussie : 12 captures + 6 arbres, captures « avant » conservées.
- [ ] Aucune dépendance ajoutée à `package.json`.

---

### 5.1 — 14.1 Socle responsive

**Voie** : normale (provider TS dans `app.config.ts`, config de build). Sous-étape séparée (D7).

**Fichiers**

| Fichier | Action |
| --- | --- |
| `E:\Dev\Projects\remindme\angular.json` | `build.options.stylePreprocessorOptions.includePaths: ["src"]` (D17) |
| `E:\Dev\Projects\remindme\src\styles\_breakpoints.scss` | Créer |
| `E:\Dev\Projects\remindme\src\app\layout\main-layout\main-layout.scss` | `100dvh`, mixin `bp.mobile` |
| `E:\Dev\Projects\remindme\src\app\layout\bottom-nav\bottom-nav.scss` | Hauteur via `$bottom-nav-height` |
| `E:\Dev\Projects\remindme\src\app\app.config.ts` | Provider `MAT_DIALOG_DEFAULT_OPTIONS` |
| `E:\Dev\Projects\remindme\src\app\shared\components\activity-dialog\activity-dialog.scss` | Retirer `min-width: 440px` |

**Signatures**

```scss
// src/styles/_breakpoints.scss — utilisé par @use 'styles/breakpoints' as bp;
$mobile-max: 767px;   // = MainLayout (BreakpointObserver '(max-width: 767px)')
$compact-max: 1023px; // sidebar de l'app visible mais panneaux latéraux des pages empilés
$bottom-nav-height: 64px;
@mixin mobile { @media (max-width: $mobile-max) { @content; } }
@mixin compact { @media (max-width: $compact-max) { @content; } }
```

```ts
// src/app/app.config.ts
/** Options par défaut des modales : largeur bornée à l'écran (mobile). Garde les défauts Material. */
export const DIALOG_DEFAULT_OPTIONS: MatDialogConfig = {
  ...new MatDialogConfig(),
  maxWidth: 'calc(100vw - 2rem)',
};
// providers : { provide: MAT_DIALOG_DEFAULT_OPTIONS, useValue: DIALOG_DEFAULT_OPTIONS }
```

**Tâches ordonnées**
1. `includePaths` dans `angular.json`, puis vérifier que `ng build` **et** `ng test` compilent un
   `.scss` de composant qui fait `@use 'styles/breakpoints'` (le builder `unit-test` doit hériter
   des options de build ; sinon, repli : `@use` relatif, consigné dans les écarts).
2. `_breakpoints.scss`.
3. `main-layout.scss` : `height: 100vh; height: 100dvh;` (repli pour navigateurs anciens) ;
   remplacer la media query en dur par `@include bp.mobile`. `main-layout.ts` : ajouter seulement
   un commentaire qui renvoie à `$mobile-max`.
4. `bottom-nav.scss` : `height: bp.$bottom-nav-height`.
5. `DIALOG_DEFAULT_OPTIONS` : Material fusionne `{ ...options par défaut, ...config d'appel }` ;
   fournir un objet partiel **perdrait** les autres défauts (`hasBackdrop`, `restoreFocus`,
   `autoFocus`…), d'où `...new MatDialogConfig()`. À vérifier dans
   `node_modules/@angular/material/fesm2022/dialog.mjs` avant d'écrire. Les 7 appels existants
   gardent `width: '480px'` ; `ConfirmDialog` garde son `maxWidth: '90vw'` explicite. Pas de
   modale plein écran ni de datepicker `touchUi` (D10).
6. `activity-dialog.scss` : supprimer `min-width: 440px` (vérifier en bureau que la modale garde
   480 px et que la largeur interne n'a pas changé de façon visible).

**Tests attendus**
- `DIALOG_DEFAULT_OPTIONS` : `maxWidth` défini ; `hasBackdrop`, `restoreFocus`, `autoFocus`,
  `role` égaux à ceux de `new MatDialogConfig()`.
- `MainLayout` (spec existante, un seul test) : stub de `BreakpointObserver` (`of({ matches })`) →
  mobile : `app-bottom-nav` présent, `app-sidebar` absent ; bureau : l'inverse.
- Specs existantes du dashboard et du calendrier (`toHaveBeenCalledWith` à `width: '480px'`)
  inchangées et vertes.

**Risques** : `includePaths` non pris en compte par `ng test` ; `100dvh` non supporté par un vieux
WebView (repli `100vh`) ; défauts de dialog mal fusionnés (perte de `restoreFocus` → focus non
rendu après fermeture, accessibilité).

**Critères d'acceptation**
- [ ] À 360 et 390 px, `ActivityDialog` et `CategoryDialog` tiennent dans l'écran, sans
  défilement horizontal ; Échap ferme toujours les modales ; le focus revient au bouton d'origine.
- [ ] Bottom-nav entièrement visible sur mobile (Chrome Android / émulation).
- [ ] Rendu bureau identique aux captures « avant ».
- [ ] lint, test, build OK.

---

### 5.2 — 14.2 Dashboard

**Voie** : normale (template + 4 composants).

**Fichiers**

| Fichier | Action |
| --- | --- |
| `E:\Dev\Projects\remindme\src\app\features\dashboard\dashboard.html` | Filtre placé avant la grille dans le DOM (D8), `aria-label` des FAB (D13) |
| `E:\Dev\Projects\remindme\src\app\features\dashboard\dashboard.scss` | `row-reverse` en bureau, empilement `bp.compact`, padding mobile, FAB |
| `E:\Dev\Projects\remindme\src\app\features\dashboard\components\category-sidebar\category-sidebar.html` | Classe d'état du mode réorganisation sur `<aside>` |
| `E:\Dev\Projects\remindme\src\app\features\dashboard\components\category-sidebar\category-sidebar.scss` | Chips en ligne (retour à la ligne) en compact, colonne en mode réorganisation, contrôles ↑ / ↓ tactiles |
| `E:\Dev\Projects\remindme\src\app\features\dashboard\components\activity-grid\activity-grid.scss` | Correction de spécificité, une colonne en mobile |
| `E:\Dev\Projects\remindme\src\app\shared\components\activity-card\activity-card.scss` | Pied de card qui passe à la ligne |

**Signatures** : aucune méthode ni input/output ajouté. Seul ajout de template dans
`category-sidebar.html` : `[class.category-sidebar--reorder]="isDragMode()"` sur `<aside>`.

**Tâches ordonnées**
1. **Ordre du filtre** (D8) : `<app-category-sidebar>` placé **avant** `.dashboard-main` dans le
   DOM ; en bureau, `.dashboard-layout { flex-direction: row-reverse }` pour garder le filtre à
   droite. Ordre de lecture et de tabulation = filtres puis résultats, à toutes les largeurs.
2. **Disposition** (`dashboard.scss`) : `@include bp.compact` → `.dashboard-layout` en colonne,
   `align-items: stretch`, filtre pleine largeur au-dessus de la grille. `@include bp.mobile` →
   `:host { padding: 0 }` (le layout fournit déjà 16 px).
3. **Filtre en compact** (`category-sidebar.scss`) : `width: 100%` ; `.category-chips` en ligne
   avec `flex-wrap: wrap` (pas de défilement horizontal caché) ; bouton « Réorganiser » en
   `width: auto`. **En mode réorganisation** (`.category-sidebar--reorder`) : on revient à la
   colonne (l'animation d'échange est en `translateY`). En mobile, `.chip-controls` en ligne,
   boutons de 40 × 40 px (icône 20 px) pour séparer les zones tactiles.
4. **Grille** (`activity-grid.scss`) : dans `@include bp.mobile`, cibler aussi
   `&.grid--single, &.grid--double` (`grid-template-columns: 1fr; max-width: none`). Entre 768 et
   1023 px, `grid--double` repasse à `repeat(auto-fill, minmax(280px, 1fr))`.
5. **FAB** (`dashboard.scss`, `@include bp.mobile`) :
   `bottom: calc(#{bp.$bottom-nav-height} + 1rem); right: 1rem`. Vérifier que la dernière card
   reste entièrement visible et cliquable une fois défilée en bas (ajuster le `padding-bottom` du
   `:host` du dashboard en mobile si les 80 px de `.layout-content` ne suffisent pas pour la pile
   de deux FAB ; ne pas modifier `main-layout.scss` ici).
6. **FAB `aria-label`** (D13) : « Ajouter une catégorie », « Ajouter une activité ».
7. **ActivityCard** (`activity-card.scss`) : `.activity-card-footer { flex-wrap: wrap; gap: 0.5rem }`.
   Composant partagé : vérifier aussi le calendrier.

**Tests attendus**
- `dashboard.spec.ts` : les deux FAB ont leur `aria-label` ; `app-category-sidebar` précède
  `.dashboard-main` dans le DOM.
- `category-sidebar.spec.ts` : `category-sidebar--reorder` présent après `toggleDragMode()`,
  absent après un second appel ; tests de réorganisation existants verts.
- Le CSS n'est pas testable en jsdom : revue visuelle + humain.

**Risques** : changement d'ordre DOM → l'ordre de tabulation bureau change (filtre avant la
grille) ; `row-reverse` et animations d'entrée (`rm-card-enter`) à revoir visuellement ; chips à
nom long (30 caractères) en ligne ; `ActivityCard` partagé (effet sur le calendrier).

**Critères d'acceptation**
- [ ] 360 / 390 / 768 / 1023 px : aucun défilement horizontal, filtre au-dessus de la grille,
  grille à une colonne en mobile quel que soit le nombre de catégories.
- [ ] Bureau (≥ 1024 px) : filtre toujours à droite, tabulation filtre → grille.
- [ ] Mobile : les FAB ne recouvrent ni la bottom-nav ni la dernière card ; ils ont un nom
  accessible.
- [ ] Mode « Réorganiser » utilisable au doigt en mobile ; animation d'échange inchangée.
- [ ] ≥ 1024 px : rendu identique aux captures « avant » (hors ordre de tabulation voulu).
- [ ] lint, test, build OK ; revue visuelle sans bloquant.

---

### 5.3 — 14.3 Calendrier

**Voie** : rapide (2 fichiers de style, sans logique), suivie du reviewer avec revue visuelle
(D6). Pas de défilement automatique vers le panneau du jour (D11).

**Fichiers**

| Fichier | Action |
| --- | --- |
| `E:\Dev\Projects\remindme\src\app\features\calendar\calendar.scss` | Empilement, padding, cellules compactes |
| `E:\Dev\Projects\remindme\src\app\features\calendar\components\day-activities-panel\day-activities-panel.scss` | Largeur 100 % en compact |

**Tâches ordonnées**
1. `@include bp.compact` : `.calendar-layout` en colonne, `align-items: stretch` ; panneau du jour
   sous le calendrier, `width: 100%`.
2. `@include bp.mobile` : `:host { padding: 0 }` ; `border-spacing` de `.mat-calendar-table` réduit
   (2 à 3 px) ; pastille de retard à `top/right: 4px` ; `text-indent` réduit si le numéro du jour
   est coupé.
3. Ne pas toucher à la feuille de style générée (`categoryStylesheet`, positions en %).
4. Vérifier le budget `anyComponentStyle` (4 kB) au build prod pour `calendar.scss`.

**Tests attendus** : aucune nouvelle logique ; `calendar.spec.ts` et `day-activities-panel.spec.ts`
verts (attention à l'entrée de backlog « fuseau horaire entre minuit et 1 h »).

**Risques** : cellules de ~40 px en mobile, numéros de jour et barre de catégories serrés ;
surcharges `::ng-deep` existantes ; en mobile, le panneau du jour est sous le pli après sélection
d'une date (accepté, D11).

**Critères d'acceptation**
- [ ] 360 à 1023 px : calendrier pleine largeur, panneau du jour en dessous, sans défilement
  horizontal ; pastille de retard et barre de catégories lisibles.
- [ ] ≥ 1024 px : identique aux captures « avant ».
- [ ] lint, test, build OK ; revue visuelle sans bloquant et vérification humaine.

---

### 5.4 — 14.4 Paramètres

**Voie** : normale (7 fichiers, styles seuls ; test-writer : pas de nouvelle logique, vérifier que
les specs existantes restent vertes).

**Fichiers**

| Fichier | Action |
| --- | --- |
| `E:\Dev\Projects\remindme\src\app\features\settings\settings.scss` | Padding et gap mobile, taille du `h1` |
| `E:\Dev\Projects\remindme\src\app\features\settings\components\profile-section\profile-section.scss` | Titre de carte (mixin) ; boutons d'image et « Enregistrer » pleine largeur en mobile |
| `E:\Dev\Projects\remindme\src\app\features\settings\components\preferences-section\preferences-section.scss` | Titre de carte (mixin) ; libellés longs des toggles |
| `E:\Dev\Projects\remindme\src\app\features\settings\components\categories-section\categories-section.scss` | Titre de carte (mixin) ; troncature du nom face aux 2 boutons icônes |
| `E:\Dev\Projects\remindme\src\app\features\settings\components\data-section\data-section.scss` | Titre de carte (mixin) ; boutons en colonne pleine largeur en mobile |
| `E:\Dev\Projects\remindme\src\styles\_mixins.scss` | Mixin `card-title` (backlog, D12) |
| `E:\Dev\Projects\remindme\src\styles.scss` | Retirer `.settings-page .mat-mdc-card-title h2` (backlog, D12) |

**Signature**

```scss
// src/styles/_mixins.scss
/** Titre h2 d'une carte de Paramètres : taille des titres du dashboard, sans marges par défaut. */
@mixin card-title { .mat-mdc-card-title h2 { margin: 0; font-size: 1.17rem; } }
```

**Tâches ordonnées**
1. Mixin `card-title`, inclus à la racine des 4 `.scss` de section ; suppression de la règle
   globale. Vérifier que l'encapsulation émulée atteint bien `.mat-mdc-card-title h2` (le `h2` est
   dans le template du composant : oui) ; rendu identique avant / après.
2. `settings.scss` (`bp.mobile`) : `padding: 0`, `gap: 1rem`, `h1` réduit.
3. Données : `.buttons` en colonne, boutons `width: 100%` en mobile.
4. Profil : `.image-actions` et `.actions` en pleine largeur en mobile ; la grille d'emojis
   (`minmax(44px, 1fr)`) reste telle quelle.
5. Mes catégories : nom tronqué proprement à 30 caractères à 360 px (Material tronque déjà les
   lignes de `mat-list-item` ; vérifier seulement).

**Tests attendus** : specs existantes des 4 sections et de `settings.spec.ts` vertes. Aucune
nouvelle spec (CSS seul).

**Risques** : budget `anyComponentStyle` ; ordre de chargement des styles (le mixin dans chaque
composant remplace une règle globale de même spécificité, à vérifier visuellement) ; la grille
d'emojis à 320 px.

**Critères d'acceptation**
- [ ] 360 / 390 px : aucune troncature gênante, boutons de Données et Profil pleine largeur,
  aucune double marge latérale.
- [ ] Plus aucune règle `.settings-page` dans `src/styles.scss` ; titres identiques à avant.
- [ ] ≥ 1024 px : identique aux captures « avant ».
- [ ] lint, test, build OK ; revue visuelle sans bloquant.

---

### 5.5 — 14.5 Tests et validation

**Voie** : validation (aucun fichier de code ; seuls `docs/backlog.md` et `docs/roadmap.md` par la
session principale, sur décision humaine).

1. `npx ng lint`, `npx ng test --watch=false`, `npx ng build --configuration=production`.
2. Reviewer : revue visuelle complète de la branche (12 captures + 6 arbres) comparée aux captures
   « avant », **plus** contrôle ponctuel des bornes (D15, hors matrice permanente) : 768 × 1024 et
   1024 × 768, thème clair, 3 pages.
3. Humain : `npx ng serve`, DevTools (mode appareil : 360, 390, 768, 1024), thèmes clair et
   sombre, animations actives ; puis téléphone réel sur le réseau local (D16) :
   `npx ng serve --host 0.0.0.0` (autoriser le port dans le pare-feu Windows à la demande).
4. Mineurs restants : passe unique ou `docs/backlog.md`.
5. Proposer la mise à jour de `docs/roadmap.md` (cases de l'étape 14, note de synthèse) et le
   message de commit.

---

## 6. Récapitulatif des signatures ajoutées

| Élément | Signature |
| --- | --- |
| `src/styles/_breakpoints.scss` | `$mobile-max`, `$compact-max`, `$bottom-nav-height`, `@mixin mobile`, `@mixin compact` |
| `src/styles/_mixins.scss` | `@mixin card-title` |
| `src/app/app.config.ts` | `export const DIALOG_DEFAULT_OPTIONS: MatDialogConfig` + provider `MAT_DIALOG_DEFAULT_OPTIONS` |
| `CategorySidebar` (template) | Classe `category-sidebar--reorder` liée à `isDragMode()` |
| Composants | Aucun input / output / méthode ajouté |

---

## 7. Risques transverses

- **jsdom n'exécute pas le CSS** : la quasi-totalité de l'étape n'est vérifiable qu'à l'écran
  (revue Playwright + humain). Les specs ne couvrent que le DOM (ordre, classes, `aria-label`) et le
  provider de dialog.
- **Défilement dans `main`** : captures « page entière » inutiles ; procédure de défilement (§ 5.0).
- **Pas d'émulation tactile** dans la revue Playwright : survols (`:hover`) et zones tactiles
  restent à juger par l'humain.
- **Rendu bureau** : toute règle hors media query est une régression potentielle → comparaison
  systématique aux captures « avant ».
- **Animations** : `row-reverse` (14.2) et colonne / ligne des chips touchent des éléments animés
  (`rm-card-enter`, `rm-swap-*`) ; la fixture désactive les animations, donc vérification humaine
  **bloquante** avec animations actives.
- **Dexie / export** : aucun changement. La fixture suit le format v1 ; si `backup-validator`
  évolue, `demo-fixture.spec.ts` échoue (voulu).
- **Accessibilité** : ordre de lecture (D8), cibles tactiles, `restoreFocus` des modales (14.1).
- **API dépréciées** : aucune. `BreakpointObserver` (CDK) reste supporté ; `100dvh` avec repli.
- **Windows** : `cmd /c` dans `.mcp.json`, chemins absolus avec `\` pour l'upload, LF pour les JSON,
  JS et `.md` (Prettier).
- **Tests et fuseau horaire** : l'entrée de backlog (8 tests du calendrier en échec entre 0 h et
  1 h) peut faire échouer une vérification lancée à ce moment-là ; elle n'est pas traitée ici.

---

## 8. Backlog : embarqué ou non

| Entrée | Étape prévue | Décision |
| --- | --- | --- |
| Titres des cartes de Paramètres en style global (mixin `_mixins.scss`) | **14** | **Embarquée en 14.4** (D12) |
| Paramètres > « Mes catégories » : liste vide sans écart | 18 | Non embarquée (même fichier en 14.4, mais hors périmètre) |
| Focus perdu après déplacement d'une catégorie | 16 | Non embarquée (14.2 touche le style des contrôles, pas leur logique) |
| Contraste des badges de catégorie | 16 | Non embarquée |
| Faux timers, fuseau horaire des specs | 16 | Non embarquées (risque signalé § 7) |
| Animation de validation au calendrier | 17 | Non embarquée |
| Entrées d'audit (`CategorySidebar`, `ActivityCard`, specs) | 18 | Non embarquées |

Constats nouveaux, **hors périmètre de l'étape 14**, relevés pendant la planification. Leur sort
(ajout au backlog ou non) **n'est pas encore décidé** par l'humain ; l'étape cible indiquée n'est
qu'une suggestion :
- Bottom-nav : nom accessible différent du texte visible (« Tableau de bord » / « Accueil »,
  « Paramètres » / « Réglages », WCAG 2.5.3) — suggestion : étape 16.
- `index.html` : `lang="en"` alors que l'interface est en français — suggestion : étape 16.
- Safe-area (`viewport-fit=cover`, `env(safe-area-inset-bottom)`) pour la PWA installée — reportée
  hors de l'étape 14 (D14) ; suggestion : étape 15.
- `ActivityFeed` (`features/dashboard/components/activity-feed/`) : composant vide, non utilisé —
  suggestion : étape 18.

---

## 9. Décisions

Toutes validées par l'humain.

| # | Sujet | Décision |
| --- | --- | --- |
| **D1** (Q1) | Lancement de l'application pour la revue visuelle | L'humain lance `npx ng serve` avant le reviewer ; si l'app ne répond pas, « revue visuelle non effectuée » est un **mineur** et l'humain décide |
| **D2** (Q2) | Date de référence de la fixture | **Date figée** au 2026-12-14 via `--init-script` (`docs/fixtures/freeze-date.js`). Repli unique, seulement si l'option n'existe pas dans la version épinglée : R = date de création, dates à décaler avant chaque revue |
| **D3** (Q3) | Version de `@playwright/mcp` | Version **épinglée**, relevée par l'implementer en 14.0 ; lancée par `npx`, rien dans `package.json` |
| **D4** (Q4) | Configuration MCP | `.mcp.json` **versionné** avec `cmd /c` ; limite Windows natif documentée dans `reviewer.md` |
| **D5** (Q5) | `browser_evaluate` pour le reviewer | **Autorisé**, en lecture seule (mesures de débordement, défilement de `main`) |
| **D6** (Q6) | Reviewer en voie rapide | Oui pendant l'étape 14, avec revue visuelle ; CLAUDE.md **déjà amendé** par la session principale |
| **D7** (Q7) | Socle responsive | Sous-étape **14.1 séparée** |
| **D8** (Q8) | Ordre du filtre de catégories | **Déplacé avant la grille dans le DOM**, `row-reverse` en bureau |
| **D9** (Q9) | Sidebar de l'app entre 768 et 1023 px | **Inchangée** (pas de barre d'icônes) ; l'empilement des panneaux de page suffit |
| **D10** (Q10) | Modales en mobile | Ni plein écran ni datepicker `touchUi` ; largeur bornée par `DIALOG_DEFAULT_OPTIONS` |
| **D11** (Q11) | Défilement vers le panneau du jour (calendrier mobile) | **Non** dans l'étape 14 ; 14.3 reste en voie rapide |
| **D12** (Q12) | Entrée de backlog « titres des cartes de Paramètres » | **Embarquée en 14.4** |
| **D13** (Q13) | `aria-label` des FAB du dashboard | **Ajoutés en 14.2** |
| **D14** (Q14) | Safe-area iOS | **Hors étape 14** (pertinente pour la PWA installée) |
| **D15** (Q15) | Captures aux bornes 768 / 1024 | **Seulement en 14.5** ; matrice permanente de `reviewer.md` limitée aux 12 captures |
| **D16** (Q16) | Test sur téléphone réel | **Fait en 14.5** (`npx ng serve --host 0.0.0.0`, pare-feu Windows) |
| **D17** (Q17) | Import des partiels Sass depuis les composants | `includePaths: ["src"]` dans `angular.json` |

---

## 10. Critères d'acceptation globaux (étape 14)

- [ ] Dashboard, calendrier, paramètres : aucun défilement horizontal à 360, 390, 768, 1023 et
  1440 px, en thème clair et sombre.
- [ ] Mobile : bottom-nav entièrement visible, jamais recouverte ; modales dans l'écran.
- [ ] Cibles tactiles ≥ 24 × 24 px partout, ≥ 40 px pour les actions principales en mobile.
- [ ] Rendu ≥ 1024 px identique aux captures « avant » (aux corrections voulues près).
- [ ] Revue visuelle du reviewer sans bloquant ; vérification humaine (animations actives,
  téléphone réel) faite.
- [ ] `ng lint` 0 erreur, `ng test` vert, `ng build --configuration=production` OK.
- [ ] Aucune dépendance npm ajoutée ; outils externes (MCP Playwright épinglé, Chromium)
  documentés.
- [ ] Mise à jour de `docs/roadmap.md` et de `docs/backlog.md` proposée.
