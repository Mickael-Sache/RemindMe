# Étape 13 — Animations & Micro-interactions

> **Statut** : 13a implémentée et revue (verdict OK, points mineurs traités par une passe unique,
> cf. § 12). **Révision R1** (§ 6.5, § 6.6, § 6.8, § 10) et sous-étape **13d** : **validées par
> l'humain** (décisions D12 à D18, § 11 série 3). **13b implémentée et revue** : écarts validés par
> l'humain (D19, § 12.3), une correction demandée par le reviewer reste à appliquer par
> l'implementer (§ 12.4). **Ajout à 13c** : animation du bouton de bascule de thème (D20,
> tâche 11 bis, § 6.9) — **validée par l'humain**, animation au chargement de l'application
> incluse (D21). **Ajout à 13c** : espacement entre la liste « Mes catégories » et le bouton
> « Nouvelle catégorie » dans Paramètres (D22, tâche 9 ter, § 6.10) — **corrigé par D23** (validée
> par l'humain) après test live : la marge de D22 était annulée par Material (§ 12.5). Cas
> « Aucune catégorie » : **tranché par l'humain**, renvoyé au backlog (D25). **13d implémentée et
> revue** : écarts validés par l'humain et le reviewer (D24, § 12.6) ; correction demandée par le
> reviewer confiée à l'implementer et au test-writer (§ 12.7). **Bug constaté en test live de 13d**
> (une ligne de la liste des catégories disparaît après ↑ / ↓) : cause identifiée dans le
> comportement d'`animate.leave` d'Angular 22.0 lors d'un déplacement `@for`. Correction
> **validée par l'humain : option A** (D26, tâche 15 ter, § 6.8 a, § 12.8) — retrait du seul
> `animate.leave` de `.chip-controls`, sortie des contrôles désormais immédiate ; à implémenter.
> Questions ouvertes : voir § 11 (Q1).
> Plan rédigé par `angular-planner`.
> Base : Angular 22.0, Material 22.0 (M3), app zoneless, OnPush par défaut,
> `@angular/animations` **non installé**. Branche : `feature/etape-13`.
> Aucune dépendance npm ajoutée. Aucun changement de schéma Dexie.

---

## 1. Objectif

Ajouter des animations discrètes mais **perceptibles** (entrée échelonnée des cards de catégorie,
validation « marquer comme fait », transition entre les pages, ouverture des modales de formulaire,
fondu de l'avatar du header, bascule de l'icône de thème, réorganisation des catégories du
dashboard) et une préférence d'accessibilité **« Réduire les animations »** dans Paramètres. Le
réglage système `prefers-reduced-motion: reduce` reste prioritaire : il force la réduction et
l'interface l'indique. Tout est en CSS natif (classes statiques ou pilotées par des signaux) et
View Transitions API via le router. `animate.leave`, prévu pour la sortie des contrôles de 13d, est
retiré (D26, option A, § 12.8) : l'étape n'utilise plus aucune instruction d'animation d'Angular,
et la sortie des contrôles du mode « Réorganiser » est immédiate.

---

## 2. Découpage en sous-étapes

Découpage validé par l'humain (D8), complété par 13d (D14), par la bascule de thème (D20), par
l'espacement de la section « Mes catégories » (D22, corrigé par D23) et par la correction du bug de
disparition des lignes de 13d (D26, option A) :

| Sous-étape | Contenu | Fichiers (hors specs) | État |
| --- | --- | --- | --- |
| **13a — Socle motion & préférence d'accessibilité** | `_motion.scss` (tokens, keyframes, garde-fou), `MotionService`, champ `User.reduceMotion`, validateur, toggle dans Préférences, `MATERIAL_ANIMATIONS` | 9 | Implémentée, revue OK, passe mineure (§ 12) |
| **13b — Transitions globales** | Route (tâche 6), modales de formulaire 250 ms (tâche 7), avatar du header (tâche 8) | 8 | Implémentée, revue ; écarts validés (D19, § 12.3) ; correction reviewer à appliquer (§ 12.4) |
| **13c — Micro-interactions des cards et du header** | Stagger des catégories (tâche 9), espacement sous le titre des cards (tâche 9 bis, D18), **espacement liste → bouton « Nouvelle catégorie » dans Paramètres (tâche 9 ter, D22 corrigé par D23 ; cas vide au backlog, D25)**, « marquer comme fait » (tâche 10), entrée backlog calendrier (tâche 11), **bascule de l'icône de thème du header (tâche 11 bis, D20)** | 8 + backlog | Validée (D12, D13, D18, D20, D21, D22, D23, D25), en cours d'implémentation |
| **13d — Réorganisation des catégories** | Mode « Réorganiser » de `CategorySidebar` : apparition des contrôles, échange de position, changement d'état actif / estompé, `aria-label` des boutons ↑ / ↓ (tâches 12 à 15) ; **correction du bug de disparition des lignes après ↑ / ↓ : retrait du seul `animate.leave` de `.chip-controls`, sortie des contrôles immédiate (tâche 15 ter, D26 option A)** | 4 (+ 15 ter : 2 déjà comptés, `category-sidebar.html` et `_motion.scss`) | Implémentée, revue ; écarts validés (D24, § 12.6) ; correction reviewer en cours (tâche 15 bis, § 12.7) ; **correction du bug à implémenter (tâche 15 ter, § 12.8)** |

Chaque sous-étape fait un cycle implementer → test-writer → reviewer, passe la définition de
« terminé » et fait l'objet de son propre commit. 13b, 13c et 13d dépendent de 13a ; 13d est
indépendante de 13b / 13c. La tâche 11 bis (13c) touche `header.*`, déjà modifiés en 13b : elle
s'appuie sur l'état **commité** de 13b (correction § 12.4 incluse). La tâche 15 ter (13d) touche
`category-sidebar.html`, `_motion.scss` et `category-sidebar.spec.ts`, déjà modifiés par 13d et
15 bis : elle s'enchaîne après 15 bis, dans le même cycle 13d (pas de commit humain entre les
deux). `category-sidebar.ts` n'est **pas** modifié par 15 ter.

**13d séparée (D14)** : demande nouvelle, non couverte par D1–D11 ; composant différent
(`CategorySidebar`, aucune spec existante → à créer) ; introduisait le seul `animate.leave` de
l'étape, **retiré par D26** (option A : sortie immédiate, aucun mécanisme de remplacement).

---

## 3. État des lieux (code existant)

| Élément | Constat | Conséquence |
| --- | --- | --- |
| `app.config.ts` | `provideRouter(routes)` sans feature ; 13a a ajouté `provideAppInitializer` + `MATERIAL_ANIMATIONS` | 13b : `withViewTransitions()` ; **ne pas** décommenter `provideAnimationsAsync` (paquet absent) |
| `src/styles.scss` / `src/styles/` | `_motion.scss` créé en 13a (tokens, keyframes, bloc gaté vide) | Aucun `includePaths` dans `angular.json` → **toutes** les règles d'animation sont globales dans `_motion.scss` (classes `rm-*`), les composants ne font qu'appliquer les classes |
| `User` / `backup-validator` / `MotionService` | Faits en 13a | — |
| `MainLayout` | `<main class="layout-content">` contient le `router-outlet` ; `flex: 1`, `overflow-y: auto` → **taille identique sur toutes les pages** | Cible idéale d'un `view-transition-name` (pas de morphing de taille du groupe) ; règle posée depuis `_motion.scss`, aucun fichier de `MainLayout` modifié |
| Material 22 | Dialog : `transform: scale(0.8)` → `.mdc-dialog--open … { transform: none }`, durée inline `--mat-dialog-transition-duration` = `enterAnimationDuration` à l'ouverture (150 ms par défaut), `exitAnimationDuration` à la fermeture (75 ms par défaut) ; la modale est retirée du DOM à la fin de la durée de sortie | Modales de formulaire à 250 ms via la config d'ouverture ; **ne pas** surcharger la durée de transition en CSS (§ 12.4) |
| Material 22 — `MatCard` | `.mat-mdc-card-content > :last-child:not(.mat-mdc-card-footer) { margin-bottom: 0 }` (spécificité 0,3,0) : la **marge basse du dernier enfant** d'un `mat-card-content` est toujours annulée, y compris depuis un style de composant encapsulé ; `.mat-mdc-card-content:last-child { padding-bottom: 16px }` ne s'applique que si le contenu est le dernier enfant de la card | Un écart contenu → `mat-card-actions` se règle par un **padding**, jamais par une marge sur le dernier enfant (D23, § 6.10) |
| Modales de formulaire | 7 appels : `dashboard.ts` (4), `calendar.ts` (1), `categories-section.ts` (2), tous `{ data, width: '480px' }` | Ajouter `...FORM_DIALOG_ANIMATION` à chaque appel |
| `ActivityGrid` | `@for (category …; track category.id)` sur `mat-card.category-card` ; `mat-card-header` sans surcharge : padding Material `16px 16px 0` puis `mat-card-content` à `padding-top: 0` → **la première `app-activity-card` touche le titre** (« Voiture 1 ») | Classe d'entrée + `[style.--stagger-index]` ; espacement sous le titre (D18, § 6.6) |
| `CategoriesSection` (Paramètres > « Mes catégories ») | `mat-card-content` contient soit `<p class="empty">` (`margin: 1rem 0`), soit un `<mat-list>` (padding MDC `8px 0`), **dernier enfant** dans les deux cas → leur marge basse est annulée par Material ; `mat-card-content` sans padding bas (suivi de `mat-card-actions`) ; `mat-card-actions` surchargé à `padding: 0 1rem 1rem` → **aucun padding haut**. Écart réel avant « Nouvelle catégorie » : 8 px (padding de la liste) avec des catégories, **0** dans le cas vide. La marge `0.5rem` posée par D22 est sans effet (§ 12.5). Aucune media query dans `features/settings` | Padding bas de `mat-list` à 1rem (D23, § 6.10) ; cas vide hors périmètre, au backlog (D25) |
| `DataSection` (Paramètres > « Données ») — référence visuelle de D23 | Texte et boutons dans le **même** `mat-card-content` ; `.hint { margin: 0 0 1rem }` n'est pas le dernier enfant (suivi de `.buttons` et `.status`) → 16 px entre le bas du texte et le haut des boutons ; pas de `mat-card-actions` | Écart cible de la section « Mes catégories » : 16 px |
| `ActivityCard` (shared) | `@Input() activity` ; objet remplacé immuablement par `markAsDone` / `undoMarkAsDone`. Le dashboard ne trie pas les activités (`filter` seulement) → la card **n'est pas déplacée** dans le DOM après « Fait ». `:host { margin-bottom: 0.5rem }` entre deux activités | Détection dans `ngOnChanges` ; l'animation n'est pas interrompue par un déplacement |
| `Header` — avatar | `@switch (avatarKind())` : `img` / emoji / `mat-icon account_circle`. Changement image → image ou emoji → emoji : **même nœud réutilisé**, seul `src` / le texte change → aucune animation possible sans recréation | `@for` à un élément tracké par la valeur de l'avatar (§ 6.5) — fait en 13b |
| `Header` — bascule de thème | Bouton `mat-icon-button` (`(click)="onToggleTheme()"`, `aria-label` dynamique « Passer en thème sombre » / « Passer en thème clair ») ; `<mat-icon>` unique dont **seul le texte** change (`dark_mode` ↔ `light_mode`) → même nœud, **aucune animation** aujourd'hui. `ThemeService.toggleTheme()` applique le thème (signal `currentTheme` + classe) **immédiatement**, puis persiste dans le profil | Même technique que l'avatar : `@for` à un élément tracké par le nom de l'icône + classe statique (§ 6.9). Changement d'icône synchrone au clic → animation immédiate, indépendante de l'écriture Dexie |
| `CategorySidebar` (`features/dashboard/components/category-sidebar/`) | `@for (category of categories; track category.id)` sur `.chip-row` ; en mode réorganisation (`isDragMode`), `@if` insère `.chip-controls` (↑ / ↓, **sans `aria-label`**) devant chaque chip ; `moveCategoryUp/Down` échange deux voisins et fait `categoryService.categories.set(...)` **avant** `await reorder()` (mise à jour optimiste) ; classes `chip--active` (fond) et `chip--empty` (opacité 0.4) | 13d (§ 6.8) ; `aria-label` ajoutés en 13d (D16) ; focus et écart d'architecture au backlog (D16, D17). **Après 13d** : `animate.leave` sur `.chip-controls` (vue imbriquée `@if` dans chaque ligne `@for`) → la ligne déplacée par `@for` est retirée du DOM à la fin de l'animation de sortie (bug, § 12.8) → D26 (option A : retrait d'`animate.leave`) |
| `DayActivitiesPanel` (calendrier) | Après « Fait », l'activité sort de la liste du jour | Hors périmètre, backlog (D3) |
| `test-setup.ts` | `window.matchMedia` mocké (`matches: false`) ; jsdom n'implémente pas `Element.getAnimations` → dans Angular 22.0, `areAnimationSupported` vaut `false` et `animate.enter` / `animate.leave` sont **inactifs en TestBed** | Specs : redéfinir le mock pour simuler le réglage système ; un bug lié à `animate.leave` n'est pas reproductible en spec (§ 12.8) |

**Échelle d'espacement** : le projet n'a pas de tokens d'espacement (`--space-*`) ; les `.scss`
utilisent une échelle en `rem` récurrente : 0.25 / 0.4 / 0.5 / **0.75** / 1 / 1.5 rem. L'écart
titre → contenu vaut déjà **0.75rem** ailleurs (`category-sidebar.scss` : `.sidebar-header`
`margin-bottom: 0.75rem` ; `day-activities-panel.scss` : `margin-bottom: 0.75rem`). Dans la page
Paramètres, l'écart de référence entre blocs d'une section est **1rem** (`padding-top: 1rem` du
contenu de `data-section`, `preferences-section`, `profile-section` ; `.hint` → boutons de
`data-section` ; marge haute de `.empty` de `categories-section` — sa marge basse est annulée par
Material, cf. ci-dessus ; padding latéral / bas de `mat-card-actions` à 1rem).

---

## 4. Choix techniques

| Besoin | Mécanisme retenu | Pourquoi |
| --- | --- | --- |
| État « animations réduites » | `MotionService` : `reducedMotion = système OU utilisateur`, classe `reduce-motion` sur `<html>` | Une seule source pour CSS, router et Material |
| Persistance de la préférence | Champ `reduceMotion` du profil + cache `localStorage` pour le boot | Suit l'export/import (D9) |
| Gating CSS | Toutes les règles d'animation sous `@media (prefers-reduced-motion: no-preference) { html:not(.reduce-motion) { … } }` | Sous réduction, les règles n'existent pas → aucun état intermédiaire invisible |
| Animation à l'insertion d'un élément (cards, avatar, icône de thème, contrôles du mode réorganisation) — D12 | **Classe CSS statique** portant une `animation` (`class="… rm-card-enter"`), et non plus `animate.enter` | Une animation CSS démarre à chaque insertion de l'élément dans le DOM, sans dépendre d'Angular : comportement garanti, identique au premier rendu et aux ré-insertions. `animate.enter` n'apporte ici que le retrait de la classe après coup, inutile |
| Changement d'état sans insertion (marquer comme fait, échange de position) | Classe pilotée par un signal + `@keyframes` | Pas d'insertion DOM |
| Sortie d'un élément (contrôles du mode réorganisation, 13d) — **révisé D26, option A** | **Aucune animation de sortie** : `@if` retire les contrôles immédiatement à « Terminer ». Plus d'`animate.leave` | `animate.leave` placé dans une vue imbriquée (`@if`) d'une ligne `@for` fait **retirer la ligne entière** quand `@for` la déplace (Angular 22.0, § 12.8). Une sortie pilotée par signal a été jugée trop lourde par l'humain pour un gain négligeable |
| Transition de route — D12 | `withViewTransitions` + `view-transition-name: rm-page` sur `.layout-content`, racine figée | Le fondu enchaîné par défaut du navigateur sur `root` est peu perceptible (cf. § 6.5) |
| Modales Material | `enterAnimationDuration: '250ms'` + surcharge CSS de l'état initial (transform seulement, pas de la durée) | Respect M3 (D4) ; durées pilotées par Material (§ 12.4) |
| Animations Material | `MATERIAL_ANIMATIONS.animationsDisabled` lit `reducedMotion()` | D10 (fait en 13a) |
| Échange de position (13d) — D15 | Glissement en CSS (« FLIP simplifié », `translateY(±100%)`) | Simple et testable ; passage à un FLIP mesuré en JS seulement si le rendu le justifie |

Les transitions existantes de couleur (sidebar, bottom-nav, `body` au changement de thème) sont
inchangées. **Aucun `animate.enter` ni `animate.leave`** dans l'étape après D26.

**Lisibilité (D12)** : chaque animation doit être perceptible à l'œil à vitesse normale (retour de
test live). Les durées et amplitudes ci-dessous ont été relevées en conséquence (M3 : entrées
« emphasized » 400–500 ms), tout en restant sous 600 ms et sans clignotement.

---

## 5. Fichiers

### 13a — Socle motion & préférence d'accessibilité (fait)

**Créés** : `src/styles/_motion.scss`, `src/app/core/services/motion.service.ts`.
**Modifiés** : `src/styles.scss`, `src/app/core/models/user.model.ts`,
`src/app/core/services/backup-validator.ts`, `src/app/app.config.ts`,
`src/app/features/settings/components/preferences-section/preferences-section.{ts,html,scss}`.
**Specs** : `motion.service.spec.ts` (créée), `backup-validator.spec.ts`, `storage.service.spec.ts`,
`preferences-section.spec.ts`.

### 13b — Transitions globales (implémentée ; correction § 12.4 en attente)

**Créé**

- `src/app/shared/animations/form-dialog-animation.ts` — constante `FORM_DIALOG_ANIMATION` (D11).

**Modifiés**

- `src/app/app.config.ts` — `withViewTransitions(...)`.
- `src/styles/_motion.scss` — keyframes `rm-fade-out`, `rm-page-in`, `rm-avatar-in` ; règles view
  transitions, modales, avatar. **Correction § 12.4** : retrait de la surcharge
  `transition-duration` sur `.mat-mdc-dialog-inner-container` et correction du commentaire des
  modales.
- `src/app/features/dashboard/dashboard.ts` — 4 appels `dialog.open`.
- `src/app/features/calendar/calendar.ts` — 1 appel.
- `src/app/features/settings/components/categories-section/categories-section.ts` — 2 appels.
- `src/app/layout/header/header.ts` — `avatarKeys`.
- `src/app/layout/header/header.html` — `@for` à un élément + classe `rm-avatar-enter`.

**Specs** : `header.spec.ts`, `src/app/app.config.spec.ts` (créée) ; specs dashboard / calendar /
categories-section.

### 13c — Micro-interactions des cards et du header

**À modifier**

- `src/styles/_motion.scss` — keyframes `rm-card-complete`, `rm-theme-icon-in` ; règles stagger,
  validation et icône de thème ; suppression de `rm-card-pulse`.
- `src/app/features/dashboard/components/activity-grid/activity-grid.html`
- `src/app/features/dashboard/components/activity-grid/activity-grid.scss` — espacement sous le
  titre de la card de catégorie (D18, § 6.6).
- `src/app/features/settings/components/categories-section/categories-section.scss` — **padding**
  bas de la liste des catégories à 1rem, avant le bouton « Nouvelle catégorie » (D23, tâche 9 ter,
  § 6.10) ; remplace le `margin-bottom: 0.5rem` de D22, inefficace (§ 12.5).
  `categories-section.html` **non modifié**. Cas « Aucune catégorie » non traité (D25, backlog).
- `src/app/shared/components/activity-card/activity-card.ts`
- `src/app/shared/components/activity-card/activity-card.html`
- `src/app/layout/header/header.ts` — `themeIconKeys` (tâche 11 bis, § 6.9).
- `src/app/layout/header/header.html` — `@for` à un élément sur l'icône de thème + classe
  `rm-theme-icon-enter` (tâche 11 bis).
- `docs/backlog.md` — entrée « animation de validation au calendrier » (§ 6.7).

**Specs** : `activity-grid.spec.ts`, `src/app/shared/components/activity-card/activity-card.spec.ts`
(**à créer**), `src/app/layout/header/header.spec.ts` (bloc « bascule de thème » complété).
`categories-section.spec.ts` : aucun ajout (tâche 9 ter purement visuelle), doit rester vert.

### 13d — Réorganisation des catégories

**À modifier**

- `src/styles/_motion.scss` — keyframes `rm-swap-*`, `rm-controls-*` ; règles du mode
  réorganisation et des états de chip. **Correction § 12.7** : commentaire du `z-index` de
  `.rm-swap-from-below`. **Tâche 15 ter (D26, option A)** : **supprimer** la classe
  `.rm-controls-leave` (bloc gaté) et les `@keyframes rm-controls-collapse` (hors bloc gaté),
  devenues inutiles ; adapter le commentaire du mode « Réorganiser » (plus de repli à la sortie).
  `.rm-controls-enter` et `@keyframes rm-controls-expand` **conservées** telles quelles.
- `src/app/features/dashboard/components/category-sidebar/category-sidebar.ts` — état
  `lastMove`, injection de `MotionService`, `onSwapAnimationEnd`. **Non modifié par 15 ter** :
  `toggleDragMode()` (bascule de `isDragMode` + remise à `null` de `_lastMove`) convient tel quel à
  une sortie immédiate ; aucun état d'animation des contrôles à gérer.
- `src/app/features/dashboard/components/category-sidebar/category-sidebar.html` — classes
  d'échange sur `.chip-row`, classe statique `rm-controls-enter` sur `.chip-controls`, `aria-label`
  des boutons ↑ / ↓ (D16). **Tâche 15 ter (D26, option A)** : **retirer uniquement l'attribut
  `animate.leave="rm-controls-leave"`** de `.chip-controls` ; la classe statique
  `rm-controls-enter` et tout le reste du template sont inchangés.
- `src/app/features/dashboard/components/category-sidebar/category-sidebar.scss` — exposer l'écart
  entre lignes en variable (`--chip-row-gap`), pour que le déplacement CSS soit exact. Non modifié
  par 15 ter.

**Specs** : `src/app/features/dashboard/components/category-sidebar/category-sidebar.spec.ts`
(**à créer** ; trois cas complétés par la correction § 12.7 ; **15 ter** : adaptation du cas
« retrait après Terminer » et cas de non-régression « lignes conservées après échange », § 8).

Fichiers touchés par 15 ter : `category-sidebar.html`, `category-sidebar.spec.ts`,
`_motion.scss` (3 fichiers).

Aucun nouveau composant `shared/`. `CLAUDE.md` (dossier `shared/animations/`, service `Motion`) est
mis à jour par la session principale, hors de ce plan.

---

## 6. Détail et signatures

### 6.0 `src/styles/_motion.scss` (13a, complété en 13b / 13c / 13d)

Tokens et keyframes posés en 13a (inchangés) : `--motion-duration-short` 150 ms,
`--motion-duration-medium` 250 ms, `--motion-duration-long` 400 ms, easings M3 standard et
emphasized-decelerate, `--motion-stagger-step` 60 ms, `--motion-stagger-max` 8 ; keyframes
`rm-fade-in`, `rm-fade-up`, `rm-check-pop`, `rm-card-pulse`.

Ajouts R1 (à poser dans la sous-étape qui les utilise) :

```scss
:root {
  --motion-duration-emphasized: 500ms;                         // M3 long2, entrées marquées
  --motion-easing-accelerate: cubic-bezier(0.3, 0, 1, 1);      // M3 emphasized-accelerate (sorties)
}
@keyframes rm-fade-out { to { opacity: 0; } }                                  // 13b
@keyframes rm-page-in  { from { opacity: 0; transform: translateY(16px); } }   // 13b
@keyframes rm-avatar-in { from { opacity: 0; transform: scale(0.5); } }        // 13b
@keyframes rm-theme-icon-in { from { opacity: 0; transform: rotate(-180deg) scale(0.4); } } // 13c (D20)
```

Préfixe `rm-` : noms globaux stables (pas de renommage par l'encapsulation émulée).

`--motion-easing-accelerate` reste utilisé par la sortie des pages (`rm-fade-out`, § 6.5) après le
retrait de `.rm-controls-leave` (D26) : ne pas le supprimer.

**Emplacement des `@keyframes`** : toutes les `@keyframes` sont déclarées **hors** du bloc gaté
`@media (prefers-reduced-motion: no-preference) { html:not(.reduce-motion) { … } }`, y compris
`rm-controls-expand` et `rm-swap-*` de 13d (D24, écart (c) § 12.6). Une `@keyframes` seule n'anime
rien : sous réduction, les **classes** qui les référencent n'existent pas, donc aucune animation.

### 6.1 – 6.4 (13a, implémenté)

Inchangés par rapport à la version validée : `MotionService` (§ 6.1), modèle et validation
(§ 6.2), toggle dans Préférences (§ 6.3), `MATERIAL_ANIMATIONS` (§ 6.4). Écarts constatés à
l'implémentation : § 12.

Rappel `MotionService` : `systemReducedMotion`, `userReducedMotion`, `reducedMotion` (signaux
lecture seule), `setUserReducedMotion(enabled: boolean): Promise<void>`.

### 6.5 Transitions globales (13b) — révisé R1, validé (D12), écarts D19

#### Route

`app.config.ts` :

```ts
provideRouter(
  routes,
  withViewTransitions({
    skipInitialTransition: true,
    onViewTransitionCreated: ({ transition }) => {
      // exécuté en contexte d'injection (documenté par Angular) : inject() autorisé
      if (inject(MotionService).reducedMotion()) transition.skipTransition();
    },
  })
),
```

**Vérification de visibilité** (R1) :

- Sans CSS, Chrome applique sur `::view-transition-old(root)` / `::view-transition-new(root)` un
  fondu enchaîné de 250 ms. Header, sidebar et bottom-nav étant identiques avant et après, seul le
  contenu change, et un fondu enchaîné court entre deux contenus de même gabarit **est à peine
  perceptible** ; la version précédente du plan le raccourcissait à 200 ms, ce qui l'aurait rendu
  encore moins visible.
- Correction : isoler le contenu dans son propre groupe et lui donner une vraie animation
  séquencée (sortie rapide, entrée montante plus longue). `.layout-content` a la même taille sur
  toutes les pages → le `::view-transition-group(rm-page)` n'a pas de morphing de taille.

`_motion.scss` (dans le bloc gaté `html:not(.reduce-motion)`, le `&` vaut `html:not(.reduce-motion)`) :

```scss
.layout-content { view-transition-name: rm-page; }

// Racine figée : header / sidebar / bottom-nav basculent sans fondu (état actif instantané).
&::view-transition-old(root),
&::view-transition-new(root) { animation: none; }

&::view-transition-group(rm-page) { animation-duration: 0s; } // pas de morphing
&::view-transition-old(rm-page) {
  animation: rm-fade-out var(--motion-duration-short) var(--motion-easing-accelerate) both;
}
&::view-transition-new(rm-page) {
  animation: rm-page-in var(--motion-duration-long) var(--motion-easing-emphasized-decelerate)
    var(--motion-duration-short) both; // démarre quand l'ancien contenu a disparu
}
```

- Durée totale ≈ 550 ms ; les interactions sont bloquées pendant la transition (comportement
  natif), acceptable pour une navigation.
- Interaction avec `.reduce-motion` : les pseudo-éléments `::view-transition-*` sont attachés à
  `<html>`, donc `html:not(.reduce-motion)::view-transition-old(rm-page)` les cible bien. Sous
  réduction : (1) `skipTransition()` en JS ; (2) en CSS, ni `view-transition-name` ni animation
  n'existent. Si la préférence change en cours de transition, la suivante en tient compte.
- `skipInitialTransition: true` : pas d'animation au chargement de l'application.
- Le nom `rm-page` est unique (un seul `<main class="layout-content">`).
- Navigateurs sans View Transitions (Firefox < 144, jsdom) : navigation instantanée.

#### Modales de formulaire

`src/app/shared/animations/form-dialog-animation.ts` (inchangé) :

```ts
/**
 * Animation d'ouverture des modales de formulaire (ActivityDialog, CategoryDialog).
 * 250 ms = token M3 « medium1 » pour l'entrée d'un dialog ; Material utilise 150 ms par défaut.
 * Sortie laissée au défaut Material (75 ms). Ignoré quand les animations sont réduites
 * (MATERIAL_ANIMATIONS / prefers-reduced-motion).
 */
export const FORM_DIALOG_ANIMATION: Pick<MatDialogConfig, 'enterAnimationDuration'> = {
  enterAnimationDuration: '250ms',
};
```

Les 7 appels deviennent `{ data: …, width: '480px', ...FORM_DIALOG_ANIMATION }`.

`_motion.scss` (bloc gaté) — **version de référence après D19 et la correction § 12.4** :

```scss
// Modales de formulaire : montée + zoom à l'ouverture (250 ms via enterAnimationDuration) ;
// sortie laissée au défaut Material (fondu de 75 ms, exitAnimationDuration).
.mat-mdc-dialog-container:has(app-activity-dialog, app-category-dialog) {
  .mat-mdc-dialog-surface {
    transform: translateY(32px) scale(0.92); // D19 : plus marqué que le scale(0.8) / 150 ms de Material
    transition-timing-function: var(--motion-easing-emphasized-decelerate);
  }

  // Plus spécifique que la règle précédente : indispensable pour l'état ouvert / fermeture.
  &.mdc-dialog--open .mat-mdc-dialog-surface,
  &.mdc-dialog--closing .mat-mdc-dialog-surface {
    transform: none;
  }
}
```

- **État initial** `translateY(32px) scale(0.92)` (D19, écart (a) § 12.3) au lieu de
  `translateY(24px) scale(0.96)` initialement prévu : jugé conforme à l'ouverture par l'humain.
- **Règle `.mdc-dialog--closing`** (D19, écart (b)) : à la fermeture, Material retire
  `mdc-dialog--open` et pose `mdc-dialog--closing` ; sans cette règle, la surface repartirait vers
  l'état initial (descente + rétrécissement) pendant le fondu. Elle reste à sa place : sortie par
  fondu seul, comme le comportement Material.
- **Aucune surcharge de durée** (`transition-duration`) : Material pose déjà
  `--mat-dialog-transition-duration` = `enterAnimationDuration` (250 ms) à l'ouverture et
  `exitAnimationDuration` (75 ms) à la fermeture, et retire la modale du DOM au bout de la durée de
  sortie. Une durée CSS plus longue que 75 ms à la fermeture coupe le fondu en cours → disparition
  brutale (§ 12.4).

`ConfirmDialog` garde l'animation Material par défaut.

#### Avatar du header

**Analyse (R1)** — le fondu peut-il se déclencher sur un changement quasi instantané ?

- Code actuel : `@switch` ne recrée le nœud que si le **type** change (image / emoji / icône).
  Image → image ou emoji → emoji : même nœud, seul `src` ou le texte change → **aucune animation
  n'est possible**, quel que soit le mécanisme.
- Avec un `@for` à un élément tracké par la valeur de l'avatar, tout changement de valeur détruit
  et recrée le nœud. Une animation CSS portée par une classe **statique** démarre à l'insertion du
  nœud, indépendamment de la durée du changement de données et du chargement de l'image (image en
  mémoire, data URL déjà décodée : aucune différence). Le fondu est donc garanti.
- Image non encore décodée à l'insertion : les premières frames sont vides, mais l'élément est de
  toute façon à opacité ~0 au début de l'animation → pas de saut visible.
- Mêmes données ré-émises (ex. changement du nom seul) : même clé → pas de recréation, pas de
  fondu parasite. Deux changements dans le même cycle de détection (ex. `null` puis `😊` groupés)
  avec une valeur finale identique à l'initiale : pas de recréation, ce qui est le comportement
  attendu (rien n'a changé à l'écran).
- Visibilité : l'avatar fait ~32 px et l'utilisateur regarde le formulaire du profil → un fondu
  d'opacité seul de 250 ms passe inaperçu. Retenu : opacité **+ échelle** (0.5 → 1) sur 500 ms.

`header.ts` :

```ts
/** Liste à un élément trackée par la valeur de l'avatar : tout changement recrée le nœud et rejoue l'animation d'entrée. */
readonly avatarKeys = computed(() => [this.user()?.avatar ?? '']);
```

`header.html` :

```html
@for (key of avatarKeys(); track key) {
  @switch (avatarKind()) {
    @case ('image') { <img class="avatar-img rm-avatar-enter" [src]="user()!.avatar" alt="" /> }
    @case ('emoji') { <span class="avatar-emoji rm-avatar-enter" aria-hidden="true">…</span> }
    @default { <mat-icon class="avatar-placeholder rm-avatar-enter">account_circle</mat-icon> }
  }
}
```

`_motion.scss` (bloc gaté) :

```scss
.rm-avatar-enter {
  animation: rm-avatar-in var(--motion-duration-emphasized) var(--motion-easing-emphasized-decelerate) both;
}
.avatar-placeholder.rm-avatar-enter { animation-delay: var(--motion-duration-short); }
```

Pendant un reset, l'état `null` dure quelques dizaines de ms : l'icône, retardée de 150 ms et à
opacité 0 (`both`), est remplacée avant d'être visible. `transform` sur l'élément interne du bouton
icône : pas d'impact sur la zone de clic ni sur le ripple (portés par le bouton).

### 6.6 Micro-interactions des cards (13c) — révisé R1, validé (D12, D13, D18)

**Stagger** — `activity-grid.html` :

```html
<mat-card appearance="outlined" class="category-card rm-card-enter"
          [style.--stagger-index]="$index">
```

`_motion.scss` (bloc gaté) :

```scss
.rm-card-enter {
  animation: rm-card-in var(--motion-duration-emphasized) var(--motion-easing-emphasized-decelerate) both;
  animation-delay: calc(min(var(--stagger-index, 0), var(--motion-stagger-max)) * var(--motion-stagger-step));
}
@keyframes rm-card-in { from { opacity: 0; transform: translateY(24px) scale(0.98); } }
```

- Amplitude relevée (8 px → 24 px, 250 → 500 ms) pour être perceptible (D12). Pas de délai
  supplémentaire au-delà de la 8e card (480 ms) → dernière card visible à ~1 s au plus.
- Classe statique : l'animation joue à chaque insertion de la card (arrivée sur `/dashboard`,
  réaffichage via le filtre). `loadAll()` ne ré-anime pas (`track category.id`, nœuds conservés).
- Combinaison avec la transition de route : le stagger joue en direct dans
  `::view-transition-new(rm-page)` ; l'entrée du contenu étant retardée de 150 ms, les premières
  cards sont encore en mouvement quand le contenu apparaît. **Décalage de 60 ms conservé tel quel
  (D13).**

**Espacement sous le titre de la card de catégorie (D18)** — `activity-grid.scss`.

Constat : `mat-card-header` garde le padding Material `16px 16px 0` et `mat-card-content` n'a pas
de padding haut → la première `app-activity-card` est collée au titre (ex. « Voiture 1 »). Ajout,
dans le bloc `.category-card` existant :

```scss
.category-card {
  // …
  mat-card-header {
    padding-bottom: 0.75rem; // écart titre → contenu, même valeur que .sidebar-header et DayActivitiesPanel
  }
}
```

- Valeur **0.75rem** (12 px) : palier de l'échelle `rem` du projet déjà utilisé pour l'écart
  titre → contenu (§ 3) ; supérieure aux 0.5rem séparant deux activités, pour que le titre reste
  visuellement détaché du groupe d'activités.
- `padding-bottom` sur l'en-tête plutôt que `padding-top` sur le contenu : ne touche pas à la règle
  `::ng-deep .mat-mdc-card-content` existante et s'applique aussi à l'état vide.
- `mat-card-header` est un élément du template d'`ActivityGrid` : l'encapsulation émulée suffit,
  **pas de `::ng-deep`**. Le sélecteur `.category-card mat-card-header[_ngcontent-…]` est plus
  spécifique que `.mat-mdc-card-header` de Material → aucune `!important`.
- État vide : « Aucune activité » a déjà `padding: 0.75rem 0` → l'écart titre → texte passe à
  1.5rem. Acceptable (message centré) ; à confirmer en vérification visuelle.
- Desktop et mobile : même valeur (la grille passe à une colonne sous 768 px, le gabarit de la card
  ne change pas). Les reprises mobiles éventuelles relèvent de l'étape 14.

**Marquer comme fait** — `ActivityCard` (signatures inchangées) :

```ts
export class ActivityCard implements OnChanges {
  private readonly motionService = inject(MotionService);
  private readonly _justCompleted = signal(false);
  /** true juste après le passage à « fait aujourd'hui », jusqu'à la fin de l'animation. */
  readonly justCompleted = this._justCompleted.asReadonly();

  ngOnChanges(changes: SimpleChanges): void;
  /** Remet justCompleted à false quand l'animation de la card elle-même se termine. */
  onCompletionAnimationEnd(event: AnimationEvent): void;
}
```

- `ngOnChanges` : ignorer si pas de `changes['activity']` ou `firstChange`. Pas fait → fait **et**
  `!reducedMotion()` ⇒ `set(true)` ; fait → pas fait ⇒ `set(false)`. Déclenché par le succès réel
  de l'écriture, jamais au premier rendu.
- `onCompletionAnimationEnd` : n'agit que si `event.target === event.currentTarget`.
- Template : sur `mat-card.activity-card`, `[class.rm-card-complete]="justCompleted()"` et
  `(animationend)="onCompletionAnimationEnd($event)"` ; classe `rm-state-fade` sur `.btn-done`.
- `_motion.scss` (bloc gaté), amplitudes relevées (D12) :

```scss
@keyframes rm-card-complete {
  0%   { transform: none; box-shadow: 0 0 0 0 color-mix(in srgb, var(--status-ok) 60%, transparent); }
  35%  { transform: scale(1.04); box-shadow: 0 0 0 6px color-mix(in srgb, var(--status-ok) 35%, transparent); }
  100% { transform: none; box-shadow: 0 0 0 10px transparent; }
}
.rm-card-complete {
  animation: rm-card-complete var(--motion-duration-emphasized) var(--motion-easing-standard);
}
.rm-card-complete .btn-done mat-icon {
  animation: rm-check-pop var(--motion-duration-long) var(--motion-easing-emphasized-decelerate);
}
.rm-state-fade {
  transition: opacity, color, border-color, background-color;
  transition-duration: var(--motion-duration-long);
}
```

  Halo vert (`--status-ok`, déjà utilisé par l'app) + pulse 1.04 + coche qui « pop » : le retour
  est lisible même en vision périphérique. `rm-card-pulse` (13a) n'est plus utilisée → la supprimer
  de `_motion.scss` en 13c. `color-mix` : Chrome 111+, Safari 16.2+, Firefox 113+.
- La card n'est pas déplacée après « Fait » (pas de tri dans le dashboard) → l'animation n'est pas
  interrompue.

### 6.7 Entrée backlog (13c) — `docs/backlog.md`

Inchangé : section « Étape 17 — Retours d'usage » (à créer si absente) :
« Animation de validation au calendrier — dans `DayActivitiesPanel`, la card validée sort aussitôt
de la liste du jour (prochaine échéance ≥ demain) : l'animation « marquer comme fait » n'y est
pas visible. Piste : `animate.leave` (fondu de sortie) sur les cards du panneau.
*Origine : plan étape 13, décision D3.* »

Attention (D26, § 12.8) : si cette piste est reprise, ne pas placer `animate.leave` dans une vue
imbriquée (`@if`, `@switch`, `@for` interne) d'un élément de `@for` susceptible d'être **déplacé**
(tri, réordonnancement) ; vérifier en navigateur, jsdom ne l'exécute pas.

### 6.8 Réorganisation des catégories (13d) — validé (D14 à D16), écarts D24, correction D26 (option A)

Composant : `CategorySidebar` (`features/dashboard/components/category-sidebar/`), liste
« CATÉGORIES » à droite du dashboard (et non la sidebar de navigation `layout/sidebar`, qui n'a pas
de mode réorganisation). Quatre points :

**a) Entrée / sortie du mode « Réorganiser »** — les contrôles ↑ / ↓ apparaissent devant chaque
chip et la poussent vers la droite.

*Version implémentée en 13d (corrigée par D26)* :

```html
@if (isDragMode()) {
  <div class="chip-controls rm-controls-enter" animate.leave="rm-controls-leave">…</div>
}
```

Cette version provoque la **disparition de la ligne déplacée** après ↑ / ↓ (bug constaté en test
live, diagnostic § 12.8) : `animate.leave` est dans la vue `@if` imbriquée dans chaque ligne
`@for` ; quand `@for` déplace une ligne, Angular 22.0 exécute cette animation de sortie et retire
la ligne entière du DOM à sa fin, bien qu'elle ait été réinsérée.

*Version cible (D26, option A, tâche 15 ter)* — retrait du **seul** attribut `animate.leave` :

```html
@if (isDragMode()) {
  <div class="chip-controls rm-controls-enter">…boutons ↑ / ↓ inchangés…</div>
}
```

- **Entrée conservée** : classe statique `rm-controls-enter` (élargissement 500 ms, D24), inchangée.
- **Sortie immédiate** : à « Terminer », `isDragMode` passe à `false` et l'`@if` retire les
  contrôles sans animation ; les chips reprennent leur place d'un coup. Comportement **assumé par
  l'humain** (D26).
- **`category-sidebar.ts` inchangé** : `toggleDragMode()` (bascule + `_lastMove` à `null`) suffit ;
  pas de signal d'état d'animation, pas d'`effect`, pas de gestionnaire `animationend` pour les
  contrôles. Bouton « Réorganiser / Terminer » toujours lié à `isDragMode()`.
- **Conséquence prévisible, non vérifiée en navigateur** : `@for` détache puis réinsère la ligne
  qui monte à chaque échange (§ 6.8 b, § 12.8) ; une animation CSS redémarre à la réinsertion d'un
  nœud. Avec la classe statique `rm-controls-enter`, les contrôles de la ligne qui monte
  **devraient rejouer leur élargissement** (500 ms, depuis une largeur 0) pendant le glissement.
  Effet jusqu'ici masqué par le bug. À observer au test live (§ 10) ; décision en Q1 (§ 11).

`_motion.scss` après 15 ter :

```scss
// Hors bloc gaté (D24, écart (c)) — rm-controls-collapse SUPPRIMÉE (D26) :
@keyframes rm-controls-expand { from { width: 0; opacity: 0; } }

// Bloc gaté — durée D24 (plan initial : medium 250 ms) ; .rm-controls-leave SUPPRIMÉE (D26) :
// Mode « Réorganiser » : les contrôles ↑ / ↓ s'élargissent à l'entrée ; retrait immédiat à la sortie.
.rm-controls-enter {
  overflow: hidden;
  animation: rm-controls-expand var(--motion-duration-emphasized) var(--motion-easing-emphasized-decelerate) both; // 500 ms
}
```

Animer `width` des contrôles (24 px, 7 lignes) fait glisser les chips en douceur à l'entrée au
lieu d'un saut ; coût de layout négligeable. Sous réduction, la règle n'existe pas : entrée et
sortie instantanées.

**Durées (D24)** : entrée **500 ms** (`--motion-duration-emphasized`, plan initial 250 ms),
relevée après test live pour que l'élargissement soit clairement visible ; conservée. La durée de
sortie validée en D24 (**250 ms**) **n'a plus d'objet** depuis D26 : il n'y a plus d'animation de
sortie des contrôles.

**b) Échange de position (↑ / ↓)** — glissement en CSS (D15). Avec `track category.id`, Angular
**déplace** les nœuds existants : pas d'insertion, donc pas d'animation d'entrée possible. Approche
« FLIP simplifié » en CSS : la ligne déplacée et sa voisine partent visuellement de leur ancienne
place et glissent vers la nouvelle.

Précision (§ 12.8) : pour deux voisines échangées, `@for` (`LiveCollection.swap`) **détache puis
réinsère** la ligne qui finit au-dessus (la ligne cliquée pour ↑, la voisine pour ↓) ; l'autre ne
bouge pas dans le DOM. C'est ce détachement qui déclenchait la sortie imbriquée (bug D26).

```ts
type SwapDirection = 'up' | 'down';
interface CategoryMove {
  movedId: number;      // catégorie cliquée
  displacedId: number;  // voisine échangée
  direction: SwapDirection; // sens de déplacement de movedId
  seq: number;          // compteur : alterne les keyframes pour rejouer l'animation
}

export class CategorySidebar {
  private readonly motionService = inject(MotionService);
  private readonly _lastMove = signal<CategoryMove | null>(null);
  /** Dernier échange effectué, pour l'animation de glissement ; null hors animation. */
  readonly lastMove = this._lastMove.asReadonly();

  /** Classe d'animation d'une ligne pour le dernier échange ('' si non concernée). */
  swapClass(categoryId: number): string;
  /** Remet lastMove à null quand l'animation de la ligne déplacée se termine. */
  onSwapAnimationEnd(event: AnimationEvent, categoryId: number): void;
}
```

- `moveCategoryUp/Down` : `_lastMove.set(...)` **dans le même tick** que
  `categoryService.categories.set(...)` (avant `await reorder()`), uniquement si
  `!motionService.reducedMotion()` ; `seq` incrémenté à chaque échange. Bornes (index 0 vers le
  haut, dernier vers le bas) : aucun changement, comme aujourd'hui. L'écriture directe dans
  `categoryService.categories` et l'absence de gestion d'erreur de `reorder()` sont **conservées
  telles quelles** (préexistant, backlog étape 18, D17).
- `swapClass` : ligne montée → `rm-swap-from-below` ; ligne descendue → `rm-swap-from-above` ;
  suffixe `-alt` si `seq` impair. Les keyframes `-alt` sont des copies : changer de nom
  d'animation est le seul moyen CSS fiable de **rejouer** l'animation sur un même élément lors de
  clics rapides successifs (sinon la classe déjà présente ne redémarre pas).
- `toggleDragMode()` : remet `_lastMove` à `null` (à l'entrée comme à la sortie du mode) ;
  inchangé par D26.
- `onSwapAnimationEnd` : n'agit que si `event.target === event.currentTarget` et
  `categoryId === lastMove()?.movedId`.

```html
<div class="chip-row" [class]="swapClass(category.id!)"
     (animationend)="onSwapAnimationEnd($event, category.id!)">
```

**Retenu (D24, écart (b))** : `class="chip-row"` statique combiné à `[class]="swapClass(...)"`.
Angular fusionne la classe statique et la liaison `[class]` (la classe statique est conservée quand
la liaison change ou vaut `''`) : aucun conflit, pas besoin de `[class.xxx]` par classe.

`category-sidebar.scss` : `.category-chips { --chip-row-gap: 0.4rem; gap: var(--chip-row-gap); }`.

`_motion.scss` — keyframes **hors** bloc gaté (D24, écart (c)), règles dans le bloc gaté :

```scss
// Hors bloc gaté :
@keyframes rm-swap-from-below     { from { transform: translateY(calc(100% + var(--chip-row-gap, 0.4rem))); } }
@keyframes rm-swap-from-below-alt { from { transform: translateY(calc(100% + var(--chip-row-gap, 0.4rem))); } }
@keyframes rm-swap-from-above     { from { transform: translateY(calc(-100% - var(--chip-row-gap, 0.4rem))); } }
@keyframes rm-swap-from-above-alt { from { transform: translateY(calc(-100% - var(--chip-row-gap, 0.4rem))); } }

// Bloc gaté :
.rm-swap-from-below, .rm-swap-from-above, .rm-swap-from-below-alt, .rm-swap-from-above-alt {
  animation-duration: var(--motion-duration-emphasized); // 500 ms (D24 ; plan initial : long 400 ms)
  animation-timing-function: var(--motion-easing-emphasized-decelerate);
  position: relative;
}
// La ligne qui monte passe au-dessus de celle qui descend :
// ligne cliquée pour ↑, voisine pour ↓ (correction § 12.7).
.rm-swap-from-below { animation-name: rm-swap-from-below; z-index: 1; }
// … idem pour les trois autres classes (z-index: 1 sur les seules variantes from-below)
```

**Durée du glissement (D24)** : **500 ms** (`--motion-duration-emphasized`) au lieu de 400 ms,
pour que l'échange soit clairement suivi à l'œil (retour de test live). Conservée par D26.

**`z-index`** : porté par les classes `from-below`, c'est-à-dire par la ligne qui **monte**. Pour ↑
c'est la ligne cliquée ; pour ↓ c'est la **voisine** (la ligne cliquée descend et porte
`from-above`). Le commentaire initial « la ligne cliquée passe au-dessus » est faux pour ↓ :
corrigé par § 12.7. Le comportement (la ligne montante au premier plan) est conservé.

`translateY(100%)` se réfère à la hauteur propre de la ligne : exact tant que les deux lignes ont
la même hauteur (cas nominal en mode réorganisation : contrôles de 48 px sur chaque ligne). Si le
décalage sur des lignes de hauteurs différentes s'avère gênant à l'usage, passage à un FLIP mesuré
en JS (`getBoundingClientRect`) dans une étape ultérieure (D15).

**c) Changement d'état actif / estompé** (clic sur un chip hors mode réorganisation : filtre) —
aujourd'hui instantané. Conservé par D26.

```scss
.category-chips .mat-mdc-chip { transition: background-color, opacity; transition-duration: var(--motion-duration-medium); }
```

`font-weight` (600 sur l'état actif) n'est pas animable : le léger changement de largeur du texte
reste instantané.

**d) `aria-label` des boutons ↑ / ↓ (D16)** — conformité CLAUDE.md (« `aria-label` sur tout
bouton icône ») :

```html
<button mat-icon-button [disabled]="i === 0" (click)="moveCategoryUp(i)"
        [attr.aria-label]="'Monter ' + category.name">
<button mat-icon-button [disabled]="i === categories.length - 1" (click)="moveCategoryDown(i)"
        [attr.aria-label]="'Descendre ' + category.name">
```

Le maintien du focus sur le bouton cliqué après déplacement (et l'annonce éventuelle via
`LiveAnnouncer`) n'est **pas** traité en 13d : entrée au backlog (D16).

**Accessibilité** : animations décoratives ; l'ordre est porté par le DOM. Depuis D26, les
contrôles quittent le DOM dès le clic sur « Terminer » : aucun bouton ↑ / ↓ résiduel activable,
pas de fenêtre pendant laquelle un clic sur un chip serait ignoré.

### 6.9 Bascule de l'icône de thème du header (13c, tâche 11 bis) — validé (D20, D21)

Composant : `Header` (`src/app/layout/header/`), bouton « Toggle Dark/Light » à droite de
l'avatar. `ThemeService` n'est **pas** modifié : `currentTheme` (signal) change de façon synchrone
au clic (`applyTheme` avant l'écriture Dexie), l'animation part donc immédiatement, même si la
persistance échoue (le thème reste appliqué, snackbar d'erreur existante).

**Mécanisme** — identique à l'avatar (§ 6.5) : aujourd'hui seul le texte du `<mat-icon>` change
(`dark_mode` ↔ `light_mode`), le nœud est réutilisé → aucune animation possible. Une liste à un
élément trackée par le nom de l'icône recrée le `<mat-icon>` à chaque bascule ; une classe
**statique** `rm-theme-icon-enter` porte l'animation, qui démarre à l'insertion du nœud.

`header.ts` :

```ts
/**
 * Liste à un élément trackée par le nom de l'icône de thème : chaque bascule recrée le
 * <mat-icon> et rejoue l'animation d'entrée (rotation + zoom + fondu).
 */
readonly themeIconKeys = computed(() => [
  this.themeService.currentTheme() === 'light' ? 'dark_mode' : 'light_mode',
]);
```

`header.html` (le `<button>` et son `[attr.aria-label]` sont **inchangés**) :

```html
<button mat-icon-button (click)="onToggleTheme()" [attr.aria-label]="…inchangé…">
  @for (icon of themeIconKeys(); track icon) {
    <mat-icon class="rm-theme-icon-enter">{{ icon }}</mat-icon>
  }
</button>
```

`_motion.scss` (keyframe hors bloc, règle dans le bloc gaté) :

```scss
@keyframes rm-theme-icon-in { from { opacity: 0; transform: rotate(-180deg) scale(0.4); } }

.rm-theme-icon-enter {
  animation: rm-theme-icon-in var(--motion-duration-emphasized)
    var(--motion-easing-emphasized-decelerate) both;
}
```

- **Visibilité** : icône de 24 px ; un fondu seul passerait inaperçu (même constat que l'avatar).
  Demi-tour (−180°) + zoom 0.4 → 1 + fondu sur 500 ms : la lune / le soleil « tourne » en
  apparaissant, nettement perceptible à vitesse normale, sans dépasser 600 ms ni clignoter.
  Sens antihoraire (−180°) : lecture « on fait tourner le cycle jour / nuit » ; l'implementer peut
  ajuster l'amplitude (−90° à −180°) si le rendu est jugé trop appuyé, sans changer la durée.
- **Échange** : l'ancienne icône disparaît instantanément (nœud détruit) et la nouvelle entre en
  tournant depuis l'opacité 0 → pas de chevauchement ni de saut de mise en page. Un croisement
  (sortie animée de l'ancienne via `animate.leave`) est **écarté** : il imposerait de superposer
  deux icônes dans le bouton (positionnement absolu) pour un gain visuel faible.
- **Simultanéité avec le changement de couleurs** : la transition de couleur existante du `body`
  (changement de thème) joue en même temps ; elle n'est pas modifiée. La couleur de l'icône suit
  le thème : vérifier en clair **et** en sombre que l'icône reste contrastée pendant toute
  l'animation (WCAG AA en fin d'animation ; pendant l'animation, opacité < 1 transitoire,
  décoratif).
- **Réduction des animations** : la règle `.rm-theme-icon-enter` est dans le bloc
  `@media (prefers-reduced-motion: no-preference) { html:not(.reduce-motion) { … } }` → sous
  réglage système **ou** préférence, aucune animation : l'icône change instantanément (le nœud est
  toujours recréé, sans effet visible). Aucune logique TS liée à `MotionService` n'est nécessaire.
- **`transform` sur le `<mat-icon>` interne** : zone de clic, focus visible et ripple sont portés
  par le bouton → inchangés. `mat-icon` est `inline-block` : la rotation se fait autour de son
  centre (`transform-origin` par défaut), aucune règle supplémentaire.
- **Accessibilité** : `aria-label` du bouton **inchangé** (déjà dynamique : « Passer en thème
  sombre » / « Passer en thème clair ») ; `mat-icon` reste `aria-hidden="true"` (défaut Material),
  pas d'attribut à ajouter. Le focus reste sur le bouton (seul l'enfant est recréé).
- **Premier rendu (D21)** : comme pour l'avatar, l'icône joue son animation à la première insertion
  (chargement de l'app, fin de la transition de route exclue puisque le header est hors
  `rm-page`). **Accepté par l'humain** : aucune logique « premier rendu passé » (pas
  d'`afterNextRender`, pas de classe conditionnelle) ; la classe reste statique.
- `ThemeService.applyTheme` appelé ailleurs (chargement du profil, import d'une sauvegarde avec un
  autre thème) : l'icône change réellement → l'animation joue, ce qui est cohérent (rien de
  parasite si le thème ne change pas : même clé, nœud conservé).

### 6.10 Espacement liste → bouton « Nouvelle catégorie » (13c, tâche 9 ter) — validé (D22, corrigé D23)

Composant : `CategoriesSection`
(`src/app/features/settings/components/categories-section/`), section « Mes catégories » de
Paramètres. Correction visuelle hors animation, rattachée à 13c comme D18 (même nature : espacement
d'une card, aucune logique).

**Retour de test live (D23)** — la correction de D22 (`mat-list { margin-bottom: 0.5rem; }`) est
implémentée mais **sans effet** : le bouton « Nouvelle catégorie » reste collé à la dernière
catégorie (ex. « Admin », ligne secondaire « Aucune activité »). Référence visuelle demandée par
l'humain : la card « Données » juste en dessous, 1rem entre le texte et les boutons.

**Diagnostic (cause réelle)** — styles de `MatCard` (Material 22, `@angular/material/fesm2022/card.mjs`) :

```css
.mat-mdc-card-content > :last-child:not(.mat-mdc-card-footer) {
  margin-bottom: 0;
}
```

- `<mat-list>` est le **dernier enfant** de `mat-card-content` (les commentaires d'ancrage du
  `@if` ne comptent pas) → sa marge basse est remise à 0.
- Spécificité : (0,3,0) — une classe + `:last-child` + `:not(.classe)` — contre (0,1,1) pour le
  sélecteur encapsulé `mat-list[_ngcontent-…]` → la règle Material gagne, quel que soit l'ordre
  des feuilles. Le plan D22 affirmait « pas de conflit de spécificité » en ne regardant que les
  styles de la liste (`.mdc-list`), pas ceux de la card : erreur d'analyse (§ 12.5).
- Ce n'est **pas** un margin collapse : `mat-card` est un flex en colonne, `mat-card-content` est
  un élément flex (contexte de formatage propre) ; la marge n'est pas fusionnée, elle est annulée.
- Écart réel restant entre la dernière `mat-list-item` et le bouton : padding bas MDC de la liste
  (`.mdc-list { padding: 8px 0 }`) + 0 (`mat-card-content` n'a pas de padding bas : la règle
  Material `:last-child { padding-bottom: 16px }` ne s'applique pas, `mat-card-actions` le suit)
  + 0 (`mat-card-actions` surchargé à `padding: 0 1rem 1rem`, sans padding haut) = **8 px**,
  inchangé depuis avant D22.
- **Effet de bord découvert** : la même règle annule la marge basse de `<p class="empty">`
  (`.empty[_ngcontent-…]` = (0,2,0) < (0,3,0)). Dans le cas « Aucune catégorie », l'écart réel
  avant le bouton est donc **0**, et non 16 px comme l'affirmait D22. Non traité à l'étape 13
  (consigne : cas vide sans impact) : **tranché par l'humain, renvoyé au backlog (D25)**.

**Référence « Données »** (`data-section.html` / `.scss`) — texte et boutons sont dans le **même**
`mat-card-content` ; `.hint { margin: 0 0 1rem }` n'est **pas** le dernier enfant (suivi de
`.buttons` et `.status`) → la marge est conservée : **16 px** entre le bas de la boîte du texte et
le haut des boutons. Pas de `mat-card-actions` dans cette section : sa structure n'est pas
transposable telle quelle (déplacer le bouton dans `mat-card-content` modifierait le `.html`).

**Correction (D23)** — dans `categories-section.scss`, **remplacer** le bloc
`mat-list { margin-bottom: 0.5rem; }` et son commentaire (lignes 21 à 25 actuelles) par :

```scss
// Écart dernière catégorie → bouton « Nouvelle catégorie » = 1rem, comme .hint → boutons (Données).
// Padding et non marge : Material annule la marge basse du dernier enfant de mat-card-content
// (.mat-mdc-card-content > :last-child, spécificité 0,3,0). Remplace le padding bas MDC (8px).
mat-list {
  padding-bottom: 1rem;
}
```

- **Padding** : non concerné par la règle Material (qui ne touche que `margin-bottom`) ;
  `mat-list[_ngcontent-…]` (0,1,1) l'emporte sur `.mdc-list { padding: 8px 0 }` (0,1,0) → padding
  bas = 16 px (il **remplace** les 8 px MDC, il ne s'y ajoute pas) ; padding haut MDC (8 px)
  inchangé.
- **Écart rendu** : bas de la dernière `mat-list-item` → haut du bouton = **16 px exactement**
  (padding bas de la liste ; ni `mat-card-content` ni `mat-card-actions` n'ajoutent d'espace entre
  les deux ; le bouton est en haut de `mat-card-actions`, son contenu de 40 px + padding bas de
  16 px dépassant le `min-height` de 52 px). Même construction que Données : une boîte de contenu
  suivie de 1rem, puis le bouton. Écart doublé par rapport à l'état actuel (8 → 16 px).
- **Texte « Aucune activité »** : ligne secondaire d'un item MDC à deux lignes de hauteur fixe
  (64 px) ; quelques pixels (≈ 4 à 8 px selon la police) séparent le bas du texte du bas de l'item,
  comme la demi-interligne sous le texte de `.hint` dans Données. L'écart perçu texte → bouton est
  donc ≈ 1rem, du même ordre que dans Données. Valeur 1rem plutôt que 0.75rem : l'écart actuel
  (8 px) est jugé « collé » ; 0.75rem ne l'augmenterait que de 4 px, sans garantie de différence
  perceptible.
- **Fichiers** : `categories-section.scss` seul. `.html` non modifié ; règles `.empty` et
  `mat-card-actions` non modifiées.
- **Cas « liste vide »** : `mat-list` absent → **aucun changement** par construction (écart
  toujours 0 aujourd'hui) ; correction éventuelle au backlog (D25,
  `docs/backlog.md`, section « Étape 18 — Audit de simplification »).
- **Sans `::ng-deep` ni `!important`** ; encapsulation émulée → aucune autre `mat-list` de l'app
  touchée.
- **Mobile** : aucune media query dans `features/settings` ; même empilement vertical → même
  valeur, sans effet de bord. Les reprises mobiles de Paramètres relèvent de l'étape 14.
- **Accessibilité** : purement visuel ; ordre DOM, focus, zones de clic et state layer des items
  inchangés (le padding est sous le dernier item, hors des items). Thèmes clair et sombre :
  espacement indépendant des couleurs (vérification visuelle quand même, § 10).
- **Contrôle DevTools obligatoire** à l'implémentation (le premier essai a échoué faute de
  vérification dans le navigateur) : (1) styles calculés de `mat-list` : `padding-bottom: 16px` ;
  (2) distance bas de la dernière `mat-list-item` → haut du bouton « Nouvelle catégorie »
  (border-box) = **16 px** ; (3) dans Données, bas de `.hint` → haut du bouton « Exporter » =
  **16 px**. Valeurs mesurées reportées dans le résumé de l'implementer. Si (2) ≠ 16 px, identifier
  la règle en cause dans l'onglet Computed / Styles avant tout ajustement, toujours sans
  `::ng-deep` ni `!important`, et le signaler.

---

## 7. Sous-tâches ordonnées

**13a** (fait)

1. `_motion.scss` + import. 2. `User.reduceMotion` + validateur. 3. `MotionService`.
4. `app.config.ts`. 5. Toggle Préférences.
5 bis. Passe mineure post-revue (§ 12.2).

**13b** (implémentée)

6. View transitions (`rm-page`, racine figée). Vérif : sortie puis entrée montante nettement
   visibles dans Chrome ; instantané sous préférence ou système ; DevTools → Animations → vitesse
   25 % pour contrôler la séquence.
7. `FORM_DIALOG_ANIMATION` + 7 appels + CSS modales. Vérif : 4 points d'entrée ; `ConfirmDialog`
   inchangé ; Échap ferme.
8. Avatar du header (`@for` à clé + classe statique). Vérif : emoji → emoji, image → image, emoji →
   image : fondu + zoom visibles depuis Paramètres ; reset sans flash d'`account_circle`.
8 bis. **Correction reviewer (§ 12.4)** : dans `_motion.scss`, supprimer la surcharge
   `transition-duration` sur `.mat-mdc-dialog-inner-container` et remplacer le commentaire
   « fondu plus lent que le défaut Material (75 ms) » par le commentaire du § 6.5. Vérif : ouverture
   toujours en 250 ms (inchangée) ; fermeture par un fondu court, **sans disparition brutale** ;
   specs 13b vertes.

**13c**

9. Stagger des cards de catégorie (classe statique, amplitudes R1, décalage 60 ms conservé).
9 bis. Espacement sous le titre des cards de catégorie : `padding-bottom: 0.75rem` sur
   `.category-card mat-card-header` dans `activity-grid.scss` (D18). Indépendant des animations,
   testable seul en visuel.
9 ter. Espacement liste → bouton « Nouvelle catégorie » dans Paramètres > « Mes catégories »
   (D23, § 6.10) : dans `categories-section.scss`, remplacer `mat-list { margin-bottom: 0.5rem; }`
   (D22, annulé par Material, § 12.5) et son commentaire par `mat-list { padding-bottom: 1rem; }`
   avec le commentaire du § 6.10. Seul fichier touché ; indépendant des animations et des
   tâches 9 / 9 bis, testable seul en visuel. Vérif DevTools : `padding-bottom` calculé de
   `mat-list` = 16 px ; bas de la dernière `mat-list-item` → haut du bouton = 16 px, égal à
   `.hint` → « Exporter » dans Données ; à l'œil, « Aucune activité » (ou la dernière ligne) et le
   bouton nettement séparés, comme dans la card Données ; cas « Aucune catégorie » inchangé
   (D25 : backlog, rien à faire en 13c) ; clair / sombre ; desktop et mobile < 768 px.
10. « Marquer comme fait » (halo + pulse + coche) : Fait → animation ; Annuler → retour sans
    animation ; re-Fait → rejoue. Supprimer `rm-card-pulse`.
11. Entrée backlog calendrier.
11 bis. Bascule de l'icône de thème du header (D20, D21, § 6.9) : `themeIconKeys` dans `header.ts`,
    `@for` à un élément + classe `rm-theme-icon-enter` dans `header.html`, keyframe
    `rm-theme-icon-in` + règle gatée dans `_motion.scss`. Indépendante des tâches 9 à 11. Vérif :
    clic → l'icône tourne en apparaissant, en clair → sombre **et** sombre → clair ; animation
    jouée une fois au chargement de l'application (D21) ; sous réduction (préférence puis réglage
    système), changement instantané ; `aria-label` toujours correct ; focus conservé sur le bouton.

**13d** (implémentée ; correction 15 bis en cours ; correction 15 ter à faire)

12. Contrôles du mode « Réorganiser » : entrée `rm-controls-enter` (500 ms, D24), sortie
    `animate.leave` (250 ms, D24) — **sortie supprimée par la tâche 15 ter (D26, option A) :
    retrait immédiat**. Vérif : les chips glissent latéralement à l'entrée ; sous réduction,
    entrée et sortie immédiates.
13. Échange de position : `lastMove`, `swapClass`, `onSwapAnimationEnd`, keyframes `rm-swap-*`
    (glissement 500 ms, D24), `--chip-row-gap`. Vérif : ↑ / ↓ font glisser les deux lignes ; clics
    rapides répétés rejouent ; premier / dernier sans effet.
14. Transition d'état actif / estompé des chips.
15. `aria-label` « Monter {nom} » / « Descendre {nom} » sur les boutons ↑ / ↓ (D16).
15 bis. **Correction reviewer (§ 12.7)** : (1) implementer — dans `_motion.scss`, remplacer le
    commentaire du `z-index` de `.rm-swap-from-below` (« la ligne cliquée passe au-dessus de sa
    voisine ») par le commentaire du § 6.8 ; aucun changement de règle. (2) test-writer — ajouter
    dans `category-sidebar.spec.ts` les trois cas du § 12.7. Vérif : `ng test` vert, Prettier
    check OK sur les deux fichiers.
15 ter. **Correction du bug de disparition des lignes après ↑ / ↓ (D26 option A, § 6.8 a,
    § 12.8)** — après 15 bis, dans le même cycle 13d :
    1. *implementer* — `category-sidebar.html` : retirer **uniquement** l'attribut
       `animate.leave="rm-controls-leave"` de `.chip-controls` (la classe statique
       `rm-controls-enter` reste). `category-sidebar.ts` et `category-sidebar.scss` non modifiés.
       Vérif : `ng build`.
    2. *implementer* — `_motion.scss` : supprimer la règle `.rm-controls-leave` (bloc gaté) et les
       `@keyframes rm-controls-collapse` (hors bloc gaté) ; remplacer le commentaire « les
       contrôles ↑ / ↓ s'élargissent à l'entrée, se referment à la sortie » par « les contrôles
       ↑ / ↓ s'élargissent à l'entrée ; retrait immédiat à la sortie ». `.rm-controls-enter` et
       `rm-controls-expand` inchangées ; `--motion-easing-accelerate` conservé (utilisé par
       `rm-page`). Vérif : recherche `animate.leave` et `rm-controls-leave` dans `src/` →
       0 résultat **hors spec** (la spec est traitée en 3) ; `ng lint`, `ng build`.
    3. *test-writer* — `category-sidebar.spec.ts` : adapter le cas « retire les `.chip-controls`
       du DOM après Terminer » (§ 12.7, § 8) — supprimer la boucle de simulation
       `animationend` `rm-controls-leave` et son commentaire « Filet » ; assertion directe
       `length === 0` après `whenStable`. Ajouter le cas de non-régression « lignes conservées
       après échange » (§ 8). Vérif : `ng test` vert ; recherche `animate.leave` et
       `rm-controls-leave` dans `src/` → **0 résultat**.
    Puis `npx prettier --write` / `--check` sur les trois fichiers, `ng lint`, build prod,
    vérification visuelle du § 10 (13d — correction D26) **en navigateur** (jsdom n'exécute pas
    `animate.leave` : seul le test live prouve la correction).
    **Si une ligne disparaît encore après 15 ter**, le diagnostic du § 12.8 est invalidé : arrêter
    et revenir à `angular-planner` (ne pas empiler de correctifs).

Après chaque sous-étape : `npx prettier --write` puis `--check` sur les fichiers touchés (en 13c,
y compris `categories-section.scss`), `ng lint`, `ng test --watch=false`, build prod.

---

## 8. Tests attendus

TestBed n'exécute pas les animations (jsdom sans moteur d'animation ni `startViewTransition`) :
on teste **l'état** (signaux, classes, styles liés, config passée à `dialog.open`), jamais le rendu.
La visibilité réelle (D12) relève de la vérification visuelle (§ 10). Dans Angular 22.0,
`animate.enter` / `animate.leave` sont **désactivés** sous jsdom (`areAnimationSupported` exige
`document.documentElement.getAnimations`, absent de jsdom) : leurs effets ne sont pas testables
en spec (cause de la non-détection du bug D26, § 12.8).

**13a** — inchangé (fait) ; ajouts de la passe mineure en § 12.2.

**`header.spec.ts` (13b)**

- Emoji → autre emoji ⇒ nouvel élément (référence de nœud différente), portant `rm-avatar-enter`.
- Image → autre image ⇒ nouvel `<img>`.
- Changement du nom seul ⇒ **même** nœud (pas de recréation).
- `null` ⇒ icône `avatar-placeholder` ; `null` → `😊` ⇒ emoji affiché, icône absente.

**Specs dashboard / calendar / categories-section (13b)** — si elles vérifient la config de
`dialog.open`, ajouter `enterAnimationDuration: '250ms'` ; sinon un cas par fichier.

**Correction § 12.4 (13b)** — purement CSS : pas de nouveau test unitaire (jsdom ne calcule pas les
transitions) ; vérification visuelle de la fermeture. Les specs existantes restent vertes.

Pas de test unitaire de `withViewTransitions` (jsdom) : vérification manuelle.

**`activity-card.spec.ts` (nouveau, 13c)** — inchangé :

- Pas fait → fait ⇒ `justCompleted()` vrai, classe `rm-card-complete`.
- Premier rendu d'une activité déjà faite ⇒ faux.
- Fait → pas fait ⇒ faux ; changement d'input sans changement d'état ⇒ pas de déclenchement.
- Animations réduites ⇒ pas de déclenchement.
- `animationend` sur la `mat-card` ⇒ faux ; sur l'icône (bubbling) ⇒ reste vrai.
- Non-régression : clic « Fait » émet `markDone` ; bouton désactivé et « Réalisé » si fait.

**`activity-grid.spec.ts` (13c)** — chaque `mat-card.category-card` porte `rm-card-enter` et
`--stagger-index` = son index. L'espacement sous le titre (D18) est purement visuel : pas de test
unitaire (jsdom ne calcule pas les styles de mise en page).

**`categories-section.spec.ts` (13c, tâche 9 ter)** — espacement liste → bouton (D23) purement
visuel : **pas de nouveau test** (jsdom ne calcule ni la cascade Material ni la mise en page : c'est
précisément ce qui a masqué l'échec de D22 ; la preuve est la mesure DevTools du § 6.10). Le
`.html` n'étant pas modifié, les tests existants (liste, état vide « Aucune catégorie », boutons
Modifier / Supprimer, « Nouvelle catégorie », config de `dialog.open`) doivent rester verts sans
changement.

**`header.spec.ts` — bascule de thème (13c, tâche 11 bis)** — `ThemeService` déjà mocké
(`currentTheme` signal, `toggleTheme`). On teste l'état (nœud, classe, texte, attributs), jamais
l'animation visuelle :

- `themeIconKeys()` vaut `['dark_mode']` en thème clair, `['light_mode']` en sombre.
- Le bouton contient **un seul** `<mat-icon>`, portant la classe `rm-theme-icon-enter`, en clair
  comme en sombre.
- Bascule clair → sombre (`currentTheme.set('dark')` + `whenStable`) ⇒ le `<mat-icon>` est un
  **nouveau nœud** (référence différente), texte `light_mode`, classe `rm-theme-icon-enter` ;
  idem sombre → clair (texte `dark_mode`).
- Ré-émission de la même valeur (`currentTheme.set('light')` alors que déjà `light`) ou
  changement d'un autre signal (nom d'utilisateur, avatar) ⇒ **même** nœud (pas de recréation).
- `aria-label` du bouton : inchangé par rapport aux tests existants (« Passer en thème sombre » /
  « Passer en thème clair »), mis à jour après bascule ; le test existant « a un aria-label selon
  le thème courant » reste vert.
- Non-régression : clic ⇒ `toggleTheme` appelé une fois, pas de snackbar ; erreur ⇒ snackbar
  (tests existants verts).
- Réduction des animations : purement CSS (gating), **pas** de test unitaire ; vérification
  visuelle (§ 10).

**`category-sidebar.spec.ts` (nouveau, 13d)** — `CategoryService` et `MotionService` mockés.

- Nominal : ↑ sur l'index 2 ⇒ `lastMove()` = `{ movedId: id[2], displacedId: id[1], direction: 'up' }` ;
  la ligne déplacée porte `rm-swap-from-below`, la voisine `rm-swap-from-above`, les autres aucune.
- ↓ symétrique.
- Deux échanges successifs ⇒ suffixe `-alt` alterné (rejeu garanti).
- Limites : ↑ sur l'index 0 et ↓ sur le dernier ⇒ `lastMove()` reste `null`, `reorder` non appelé.
- Réduction active ⇒ ordre modifié et `reorder` appelé, mais `lastMove()` `null`, aucune classe.
- `animationend` sur la ligne déplacée ⇒ `null` ; sur un descendant (bubbling) ou sur la voisine ⇒
  inchangé.
- Sortie du mode réorganisation ⇒ `lastMove()` `null`, `.chip-controls` retiré. **Manquant à la
  première passe : ajouté par la correction § 12.7.**
- Entrée du mode ⇒ `.chip-controls` présents avec `rm-controls-enter` (inchangé par D26).
- `aria-label` (D16) : chaque bouton ↑ porte « Monter {nom} », chaque ↓ « Descendre {nom} » ;
  libellés mis à jour après un échange (nom de la ligne correspondante). **Mise à jour après
  échange manquante à la première passe : ajoutée par la correction § 12.7.**
- Non-régression : clic sur un chip hors mode ⇒ `filterToggled` émis ; en mode ⇒ rien ;
  `orderChanged` émis avec les ids réordonnés. **`filterToggled` manquant à la première passe :
  ajouté par la correction § 12.7.**
- Durées (D24), emplacement des keyframes et commentaire du `z-index` : purement CSS, **pas** de
  test unitaire ; vérification visuelle et revue (§ 10).

**`category-sidebar.spec.ts` — correction D26 option A (tâche 15 ter)** — mêmes mocks :

- *Adaptation du cas « retire les `.chip-controls` du DOM après Terminer »* (§ 12.7) : entrer en
  mode, 3 `.chip-controls` présents ; clic sur `.btn-reorder` + `detectChanges` ⇒ `isDragMode()`
  faux ; `await whenStable()` ⇒ `querySelectorAll('.chip-controls').length === 0`. **Plus aucune
  simulation d'`animationend` `rm-controls-leave`** : supprimer la boucle « Filet » et son
  commentaire. Aucune référence à `rm-controls-leave` ne doit subsister dans la spec.
- Le cas existant « ignore un autre nom d'animation » (`fireAnimationEnd(…, 'rm-controls-enter')`
  sur une ligne) reste valable tel quel : `rm-controls-enter` existe toujours.
- *Non-régression « lignes conservées après échange »* : en mode, mémoriser les nœuds `.chip-row` ;
  ↑ sur l'index 2, puis `setInput('categories', <ordre échangé>)` + `whenStable` ⇒ toujours
  3 `.chip-row`, **les mêmes nœuds** (références identiques, `isConnected` vrai), noms dans le
  nouvel ordre ; idem ↓, puis 3 échanges d'affilée sur la même catégorie (haut puis bas), puis
  « Terminer » / « Réorganiser » / nouvel échange ⇒ toujours 3 lignes, contrôles présents en mode
  et absents hors mode.
- **Limite (à conserver)** : **aucun test ne peut reproduire le bug**. Sous jsdom, `animate.leave`
  n'est pas exécuté : le cas ci-dessus passe aussi sur l'ancien template ; il verrouille le
  comportement DOM attendu mais ne prouve pas la correction. Un test reproduisant le bug avec
  `animate.leave` actif n'est **pas faisable** proprement : `areAnimationSupported` est une
  constante évaluée au chargement d'`@angular/core`, il faudrait stubber
  `Element.prototype.getAnimations` dans `test-setup.ts` avant ce chargement, pour toutes les
  specs (hors périmètre, effets de bord non maîtrisés). La preuve vient du **critère visuel
  humain** du § 10 (clics ↑ et ↓ répétés dans les deux sens, plusieurs d'affilée, puis
  « Terminer » / « Réorganiser » à nouveau) et de l'absence d'`animate.leave` / `rm-controls-leave`
  dans `src/`.
- Suppression de `.rm-controls-leave` / `rm-controls-collapse` : purement CSS, pas de test
  unitaire ; vérification par recherche (§ 10) et revue.

---

## 9. Risques

| Risque | Mitigation |
| --- | --- |
| Compatibilité export/import | Traité en 13a (champ optionnel, `isUser` + `cleanUser`, round-trip testé) |
| Schéma Dexie | Aucun changement (champ non indexé) |
| Animation « techniquement présente » mais imperceptible (retour R1) | Amplitudes et durées relevées (§ 6.5, § 6.6, § 6.8 / D24, § 6.9) ; critère d'acceptation visuel explicite par animation (§ 10) ; contrôle au panneau DevTools Animations |
| Classe d'animation statique : l'animation rejoue si l'élément est ré-inséré | Voulu (cards réaffichées par le filtre, avatar et icône de thème recréés) ; aucune ré-insertion parasite identifiée (`track` par id / clé) **sauf** les lignes de `CategorySidebar` déplacées par `@for` (détachées / réinsérées à chaque échange) : voir ligne suivante |
| D26 option A : la classe statique `rm-controls-enter` est conservée → à chaque ↑ / ↓, les contrôles de la ligne qui monte (réinsérée par `@for`) **devraient rejouer leur élargissement** (500 ms depuis une largeur 0) pendant le glissement (prédiction, non vérifiée en navigateur) | Effet visuel seulement, aucune perte de ligne ni d'état ; à observer au test live (§ 10) ; décision Q1 (§ 11) : accepter, ou backlog si gênant. Aucun correctif dans 15 ter (l'humain a écarté la classe d'entrée pilotée par signal) |
| Surcharge CSS des durées des modales Material (fermeture coupée, disparition brutale) | Constaté en revue 13b ; corrigé (§ 12.4) : les durées restent pilotées par `enterAnimationDuration` / `exitAnimationDuration`, seul le `transform` est surchargé |
| View transition : interactions bloquées ~550 ms | Durée bornée ; `skipTransition()` sous réduction |
| `view-transition-name` sur `.layout-content` (contexte d'empilement, snapshot de la zone visible) | Overlays Material hors de `<main>` (cdk-overlay-container) ; contenu défilé capturé tel qu'affiché |
| View transition + stagger cumulés au retour sur le dashboard | Accepté tel quel (D13) |
| `scale(1.04)` + halo rognés par un `overflow` parent | Vérif visuelle ; réduire à 1.02 / retirer le halo si rognage |
| Espacement sous le titre : surcharge du padding Material de `mat-card-header` | Sélecteur encapsulé plus spécifique que `.mat-mdc-card-header`, sans `::ng-deep` ni `!important` ; écart plus grand à l'état vide (1.5rem) à valider visuellement |
| Espacement liste → « Nouvelle catégorie » : règle Material `.mat-mdc-card-content > :last-child:not(.mat-mdc-card-footer) { margin-bottom: 0 }` (0,3,0) qui annule toute marge basse du dernier enfant (cause de l'échec de D22, § 12.5) | D23 : **padding** bas de `mat-list` (non concerné par la règle, et plus spécifique que `.mdc-list`) ; contrôle DevTools obligatoire avec valeurs mesurées (§ 6.10) ; aucun test jsdom ne peut le prouver ; sans `::ng-deep` ni `!important` |
| Espacement liste → « Nouvelle catégorie » : écart perçu jugé trop grand une fois la correction visible | Repli : `padding-bottom: 0.75rem` sur `mat-list` (même fichier, même règle), à décider par l'humain à la vérification visuelle |
| Cas « Aucune catégorie » : marge basse de `.empty` annulée par la même règle Material (écart réel 0 avant le bouton) | Accepté pour l'étape 13 ; **renvoyé au backlog par l'humain (D25)**, entrée présente dans `docs/backlog.md` (« Étape 18 — Audit de simplification ») |
| Icône de thème : animation au premier rendu (chargement de l'app) | Comportement identique à l'avatar ; accepté par l'humain (D21) |
| Icône de thème : rotation débordant du bouton rond (coins de l'icône pendant la rotation) | Icône 24 px carrée dans un bouton de 40–48 px : la diagonale (~34 px) reste dans le bouton ; vérif visuelle |
| Icône de thème : clics très rapides répétés | Chaque clic change la clé → nouveau nœud, l'animation repart de zéro : pas d'état bloqué ; acceptable |
| **`animate.leave` dans une vue imbriquée (`@if`) d'une ligne `@for` déplacée : la ligne entière est retirée du DOM à la fin de la sortie (Angular 22.0, bug constaté en 13d, § 12.8)** | **D26, option A** : `animate.leave` retiré, sortie des contrôles immédiate. Règle pour la suite de la roadmap : pas d'`animate.leave` dans une vue imbriquée d'un élément de `@for` susceptible d'être déplacé (rappel au § 6.7 pour la piste calendrier du backlog) ; tout usage futur d'`animate.leave` est vérifié **en navigateur** (inactif sous jsdom) |
| D26 : sortie des contrôles sans animation (saut des chips vers la gauche à « Terminer ») | **Assumé par l'humain** (D26). Aucune interaction bloquée, aucun état transitoire |
| D26 : le diagnostic repose sur la lecture du code d'Angular 22.0.0, sans reproduction en navigateur par le planner ; aucun test ne peut reproduire le bug (jsdom) | Critère visuel humain explicite (§ 10) ; prédictions vérifiables listées au § 12.8 ; si le bug persiste après 15 ter, retour au planner |
| D26 : `.rm-controls-leave` / `rm-controls-collapse` laissées orphelines, ou `rm-controls-leave` encore simulée dans la spec | Suppression explicite (tâche 15 ter) ; critère de recherche « 0 résultat dans `src/` » (§ 10) |
| Échange : lignes de hauteurs différentes (nom de catégorie sur deux lignes dans 180 px) | Léger décalage de départ, sans saut final ; accepté (D15). FLIP mesuré en JS plus tard si gênant |
| Échange : `lastMove` conservé si la réduction des animations est activée **pendant** un glissement (la classe n'a alors plus d'animation, `animationend` n'arrive jamais) | Hors périmètre de 13d (cas marginal, sans effet visible : les règles gatées disparaissent) ; renvoyé au backlog (`docs/backlog.md`, déjà consigné), § 12.6 point (e). Non traité par D26 |
| Échange : focus perdu après déplacement de la ligne du bouton cliqué (préexistant) | Hors périmètre, backlog (D16) |
| Échange : mise à jour optimiste sans gestion d'erreur de `reorder()`, écriture directe du signal du service (préexistant) | Hors périmètre, backlog étape 18 (D17) ; écarté comme cause du bug D26 (§ 12.8) |
| `:has()`, `color-mix()` | Chrome 111+, Safari 16.2+, Firefox 121+ |
| Accessibilité | Animations décoratives ; aucune info portée par le seul mouvement ; pas de clignotement > 3 Hz ; réduction respectée partout (système **ou** préférence) ; `aria-label` ajoutés en 13d ; `aria-label` de la bascule de thème inchangé ; depuis D26, contrôles retirés du DOM dès « Terminer » (aucun bouton résiduel activable) |
| API dépréciées | Aucune : pas de `@angular/animations`, pas de `NgZone`, pas de `ChangeDetectionStrategy` ; plus d'`animate.leave` après D26 |

---

## 10. Critères d'acceptation

**13a** (fait)

- [x] Toggle « Réduire les animations », persistant après rechargement.
- [x] Réglage système `reduce` : toggle coché, désactivé mais focusable, message affiché et annoncé.
- [x] Classe `reduce-motion` sur `<html>` dès le premier rendu quand la réduction est active.
- [x] Préférence active : composants Material sans animation.
- [x] Export / import : `reduceMotion` conservé ; ancien export importable.

**13b**

- [ ] Navigation Dashboard / Calendrier / Paramètres (Chrome) : l'ancien contenu disparaît puis le
      nouveau **monte en fondu, clairement visible à l'œil à vitesse normale** ; header, sidebar et
      bottom-nav restent fixes. Instantané sous réduction et sans View Transitions.
- [ ] `ActivityDialog` et `CategoryDialog` s'ouvrent en 250 ms (montée depuis 32 px + zoom depuis
      0.92, D19) depuis les 4 points d'entrée ; `ConfirmDialog` inchangé ; Échap ferme toujours.
- [ ] Fermeture de `ActivityDialog` / `CategoryDialog` (Annuler, Échap, enregistrement) : fondu
      court de Material, surface immobile, **sans disparition brutale** (§ 12.4).
- [ ] `_motion.scss` : plus aucune surcharge `transition-duration` sur
      `.mat-mdc-dialog-inner-container` ; commentaire des modales corrigé (75 ms = durée de sortie).
- [ ] Changement d'avatar depuis Paramètres (emoji → emoji, image → image, emoji ↔ image) : fondu
      + zoom de l'avatar du header **clairement visible** ; remise à zéro sans flash
      d'`account_circle`.

**13c**

- [ ] Arrivée sur `/dashboard` : les cards de catégorie **montent en fondu l'une après l'autre,
      décalage perceptible à l'œil** (60 ms, plafonné à 480 ms).
- [ ] Cards de catégorie du dashboard (ex. « Voiture 1 ») : **écart visible de 0.75rem** entre le
      titre (badge, nom, compteur) et la première activité, qui n'est plus collée au titre ; écart
      cohérent avec celui du titre « Catégories » de la sidebar. Vérifié en thème **clair et
      sombre**, en **desktop** (grille multi-colonnes) et en **mobile** (< 768 px, DevTools mode
      appareil) ; card sans activité : « Aucune activité » correctement espacé ; aucune autre card
      Material de l'app modifiée.
- [ ] Paramètres > « Mes catégories » (D23) : `categories-section.scss` ne contient plus
      `margin-bottom` sur `mat-list` mais `mat-list { padding-bottom: 1rem; }` ; **mesure
      DevTools** : `padding-bottom` calculé de `mat-list` = 16 px, et bas de la dernière
      `mat-list-item` (ex. « Admin ») → haut du bouton « Nouvelle catégorie » = **16 px**,
      **identique** à l'écart bas de `.hint` → haut du bouton « Exporter » de la card « Données »
      (16 px) ; valeurs reportées dans le résumé de l'implementer.
- [ ] Paramètres > « Mes catégories » (D23), à l'œil : le texte « Aucune activité » de la dernière
      catégorie et le bouton « Nouvelle catégorie » sont **nettement séparés (≈ 1rem)**, de façon
      comparable au texte et aux boutons de la card « Données » ; le bouton n'est plus collé à la
      liste. Cas « Aucune catégorie » **inchangé** (D25 : backlog). Vérification en thème **clair
      et sombre**, en **desktop** et en **mobile** (< 768 px, DevTools mode appareil) ; `.html`
      non modifié ; aucune autre section de Paramètres ni aucune autre `mat-list` de l'app
      modifiée ; ni `::ng-deep` ni `!important` ajoutés.
- [ ] « Fait » sur le dashboard : **halo vert, pulse de la card et coche qui « pop » visibles sans
      ralentir l'animation** ; bouton qui s'estompe vers « Réalisé » ; rien au chargement pour les
      activités déjà faites ; « Annuler » puis « Fait » rejoue l'animation.
- [ ] Entrée calendrier ajoutée à `docs/backlog.md`.
- [ ] Bouton de thème du header : à chaque clic, la nouvelle icône (lune / soleil) **tourne en
      apparaissant (rotation + zoom + fondu), clairement visible à l'œil à vitesse normale**, en
      passant du thème **clair au sombre et du sombre au clair** ; icône contrastée dans les deux
      thèmes en fin d'animation.
- [ ] Bouton de thème au chargement de l'application : l'icône joue son animation une fois, comme
      l'avatar (D21) ; aucune ré-animation tant que le thème ne change pas.
- [ ] Bouton de thème sous réduction (préférence « Réduire les animations » **et** réglage système
      `reduce`) : icône changée instantanément, aucune rotation.
- [ ] Bouton de thème : `aria-label` « Passer en thème sombre » / « Passer en thème clair » correct
      après chaque bascule ; focus conservé sur le bouton ; zone de clic et ripple inchangés ;
      thème toujours persistant après rechargement (non-régression).

**13d**

- [ ] « Réorganiser » : les contrôles ↑ / ↓ apparaissent en s'élargissant (**500 ms**, D24), les
      chips glissent latéralement ; animation **clairement visible à vitesse normale**.
      « Terminer » : contrôles retirés **immédiatement**, sans animation (D26, option A).
- [ ] ↑ / ↓ : les deux catégories échangées **glissent visiblement** l'une vers la place de
      l'autre (**500 ms**, D24) ; la ligne qui monte passe au premier plan ; clics rapides répétés :
      chaque échange est animé ; premier ↑ / dernier ↓ sans effet.
- [ ] Clic sur un chip (filtre) : passage actif ↔ estompé en fondu.
- [ ] Boutons ↑ / ↓ : `aria-label` « Monter {nom} » / « Descendre {nom} » (lecteur d'écran ou
      inspecteur d'accessibilité).
- [ ] Ordre persistant après rechargement (non-régression).
- [ ] `_motion.scss` : commentaire du `z-index` de `.rm-swap-from-below` corrigé (ligne qui monte :
      cliquée pour ↑, voisine pour ↓) ; aucune règle modifiée (§ 12.7).
- [ ] `category-sidebar.spec.ts` contient les trois cas de la correction § 12.7 (retrait de
      `.chip-controls` après « Terminer », `aria-label` mis à jour après un échange,
      `filterToggled` émis hors mode et pas en mode) ; `ng test` vert.

**13d — correction D26 option A (tâche 15 ter)**, vérifiée **en navigateur** (`ng serve`) par
l'humain, la preuve ne pouvant venir des specs :

- [ ] Après **chaque** clic ↑ **et** ↓, les deux lignes échangées (chip + contrôles) **restent
      visibles** pendant et après le glissement ; le nombre de chips de la sidebar reste égal au
      nombre de catégories (DevTools : nombre de `.chip-row`). Vérifié en haut, au milieu et en bas
      de la liste, pour une catégorie **active et une estompée**.
- [ ] **Plusieurs clics d'affilée, dans les deux sens** (au moins 5, sur la même catégorie, vers
      le haut puis vers le bas, puis sur des catégories différentes) : aucune ligne ne disparaît,
      chaque échange est animé.
- [ ] Séquence « Réorganiser » → échanges → « Terminer » → « Réorganiser » → échanges → « Terminer » :
      aucune ligne ne disparaît à aucun moment ; l'ordre affiché dans la sidebar est identique à
      celui des cards du dashboard ; aucun aller-retour par Paramètres n'est nécessaire.
- [ ] Glissement et fondu actif / estompé toujours présents ; entrée animée des contrôles
      (`rm-controls-enter`) toujours présente ; « Terminer » retire les contrôles immédiatement.
- [ ] À observer et rapporter (Q1) : lors d'un échange, les contrôles ↑ / ↓ de la ligne qui monte
      rejouent-ils leur élargissement ? Si oui, l'humain tranche Q1 (accepter ou backlog).
- [ ] Mêmes vérifications (échanges, entrée, sortie) sous réduction des animations
      (préférence **et** réglage système) : entrée et sortie instantanées, aucune ligne disparue.
- [ ] Recherche dans `src/` : **aucun** `animate.leave` **ni** `rm-controls-leave` (code, styles et
      specs) ; `rm-controls-collapse` absent de `_motion.scss`.
- [ ] Fichiers modifiés par 15 ter limités à `category-sidebar.html`, `category-sidebar.spec.ts`
      et `_motion.scss` ; `category-sidebar.ts` et `category-sidebar.scss` inchangés.
- [ ] `category-sidebar.spec.ts` : cas « retrait après Terminer » adapté (assertion directe
      `length === 0` après `whenStable`, sans simulation d'`animationend`) et cas de
      non-régression « lignes conservées après échange » ajouté ; `ng test` vert.

**Toutes**

- [ ] Sous réduction (système **ou** préférence) : aucune animation ajoutée par l'étape, aucun
      élément ne reste invisible ou bloqué.
- [ ] Thèmes clair et sombre vérifiés (halo vert lisible, icône de thème contrastée dans les deux,
      espacements D18 / D23 corrects dans les deux).
- [ ] Aucun `::ng-deep` ni `!important` ajouté par l'étape (espacements D18 et D23 compris).
- [ ] Aucune dépendance npm ajoutée ; `@angular/animations` toujours absent.
- [ ] `ng lint` 0 erreur, `ng test` vert, build prod OK, Prettier check OK.

---

## 11. Décisions

### Série 1 (actée)

- **D1** Découpage en sous-étapes. **D2** Stagger sur les cards de catégorie uniquement.
- **D3** Animation de validation : dashboard uniquement ; calendrier au backlog.
- **D4** Modales 250 ms (M3). **D5** Fondu avatar aussi pour emoji → emoji / image → image.
- **D6** Préférence « Réduire les animations », réglage système prioritaire avec message.

### Série 2 (actée)

- **D7** Toggle confirmé. **D8** Sous-étapes 13a / 13b / 13c, un cycle et un commit chacune.
- **D9** Préférence dans le profil `User`, cache `localStorage` pour le boot.
- **D10** La préférence coupe aussi les animations Material.
- **D11** Dossier `shared/animations/` accepté ; `CLAUDE.md` mis à jour par la session principale.

### Série 3 (actée — révision R1 et 13d)

- **D12** (ex-Q1) Révision R1 de 13b / 13c validée : classe statique au lieu de `animate.enter`,
  transition de route sur `rm-page` avec racine figée (~550 ms), avatar en fondu + zoom 500 ms,
  stagger 24 px / 500 ms, halo vert sur « Fait ».
- **D13** (ex-Q2) Cumul route + stagger au retour sur le dashboard accepté : décalage entre cards
  gardé tel quel (60 ms).
- **D14** (ex-Q3) 13d reste une sous-étape séparée (cycle et commit propres).
- **D15** (ex-Q4) Échange de position en CSS (« FLIP simplifié ») ; adaptation en FLIP mesuré JS
  plus tard seulement si le besoin apparaît.
- **D16** (ex-Q5) `aria-label` « Monter {nom} » / « Descendre {nom} » sur les boutons ↑ / ↓ ajoutés
  en 13d ; le focus perdu après déplacement va au backlog (`docs/backlog.md`, étape 16).
- **D17** (ex-Q6) Écarts d'architecture préexistants de `CategorySidebar` (écriture directe du
  signal `categoryService.categories`, erreur de `reorder()` non gérée) non traités en 13d ; entrée
  au backlog (`docs/backlog.md`, étape 18).
- **D18** (nouvelle demande) Espacement supplémentaire sous le titre des cards de catégorie du
  dashboard : `padding-bottom: 0.75rem` sur `mat-card-header` dans `activity-grid.scss`, intégré à
  13c (tâche 9 bis), car il touche les cards de catégorie.

### Série 4 (actée — 13b, bascule de thème et espacement Paramètres)

- **D19** (actée par l'humain) Écarts d'implémentation 13b validés : état initial des modales de
  formulaire `translateY(32px) scale(0.92)` et règle `.mdc-dialog--closing` (§ 12.3). Correction
  demandée par le reviewer à appliquer par l'implementer (§ 12.4).
- **D20** (**validée par l'humain**) Animation du bouton de bascule de thème du header : icône
  recréée à chaque bascule (`@for` à clé), rotation −180° + zoom 0.4 → 1 + fondu sur 500 ms, gatée
  par la réduction des animations ; intégrée à 13c (tâche 11 bis, § 6.9).
- **D21** (ex-Q1, actée par l'humain) Premier rendu : l'icône de thème joue son animation au
  chargement de l'application, comme l'avatar depuis 13b. Classe statique conservée ; pas de
  signal « premier rendu passé » ni d'`afterNextRender` dans `Header`.
- **D22** (actée, validée par l'humain — **remplacée par D23**) Espacement entre la dernière
  catégorie et le bouton « Nouvelle catégorie » dans Paramètres > « Mes catégories » :
  `mat-list { margin-bottom: 0.5rem; }` dans `categories-section.scss`. Implémentée mais
  **inefficace** : marge annulée par Material (§ 12.5).

### Série 5 (actée — retour de test live 13c)

- **D23** (**validée par l'humain**) Remplace la valeur et la propriété de D22 :
  `mat-list { padding-bottom: 1rem; }` dans `categories-section.scss` (padding et non marge, car
  Material annule la marge basse du dernier enfant de `mat-card-content`). Écart cible : 16 px
  entre le bas de la dernière catégorie et le haut du bouton, identique à l'écart texte → boutons
  de la card « Données » ; critère vérifié par mesure DevTools (§ 6.10, § 10). `.html` inchangé,
  cas « Aucune catégorie » et mobile sans impact ; tâche 9 ter (13c).

### Série 6 (actée — retour de test live et revue 13d)

- **D24** (**validée par l'humain**) Durées du mode « Réorganiser » relevées par rapport au plan,
  pour que les animations soient clairement visibles (retour de test live) : entrée des contrôles
  ↑ / ↓ **500 ms** (`--motion-duration-emphasized`, plan : 250 ms), sortie **250 ms**
  (`--motion-duration-medium`, plan : 150 ms), glissement de l'échange **500 ms**
  (`--motion-duration-emphasized`, plan : 400 ms). Tokens existants, durées sous 600 ms. Sont
  également validés (humain / reviewer) : `class="chip-row"` combiné à `[class]="swapClass(...)"`
  et les `@keyframes` `rm-swap-*` / `rm-controls-*` déclarées hors du bloc gaté (§ 12.6). § 6.8
  mis à jour. **Depuis D26** : la durée de sortie (250 ms) n'a plus d'objet (plus d'animation de
  sortie des contrôles) ; entrée et glissement à 500 ms inchangés.

### Série 7 (actée — question Q1 et bug de test live 13d)

- **D25** (ex-Q1, **tranchée par l'humain**) Cas « Aucune catégorie » dans Paramètres > « Mes
  catégories » (liste vide : la marge basse de `.empty` est annulée par Material, le texte
  « Aucune catégorie. » touche le bouton « Nouvelle catégorie ») : **option (a)**, non corrigé à
  l'étape 13 ; renvoyé au backlog (entrée déjà présente dans `docs/backlog.md`, section « Étape
  18 — Audit de simplification », piste : `mat-card-actions { padding: 1rem }` et
  `mat-list { padding-bottom: 0 }`). Tâche 9 ter et D23 inchangées ; l'option (b) (écart unique
  dans la tâche 9 ter) est écartée.
- **D26** (**validée par l'humain, option A**) Correction du bug de disparition des lignes de
  `CategorySidebar` après ↑ / ↓ (§ 12.8) : **retrait du seul attribut
  `animate.leave="rm-controls-leave"`** de `.chip-controls` dans `category-sidebar.html`. Sont
  **conservés** : l'entrée animée des contrôles (classe statique `rm-controls-enter`, 500 ms), le
  glissement de l'échange et le fondu actif / estompé. La sortie des contrôles en fin de mode
  « Réorganiser » devient **immédiate** (comportement assumé par l'humain). `_motion.scss` :
  suppression de `.rm-controls-leave` et des `@keyframes rm-controls-collapse`, devenues inutiles ;
  la durée de sortie D24 (250 ms) n'a plus d'objet. `category-sidebar.ts` inchangé. Spec : cas
  « retrait après Terminer » ramené à une assertion directe, sans simulation d'`animationend`.
  Tâche 15 ter (13d), fichiers `category-sidebar.html`, `category-sidebar.spec.ts`,
  `_motion.scss`. La variante « sortie pilotée par signal » (`controlsAnimation`,
  `onControlsAnimationEnd`, `effect`) est **rejetée par l'humain** (trop lourde pour un gain
  négligeable). Règle retenue pour la suite : pas d'`animate.leave` dans une vue imbriquée d'un
  élément de `@for` déplaçable.

### Questions ouvertes

- **Q1** Réélargissement prédit des contrôles de la ligne qui monte à chaque ↑ / ↓ (classe
  statique `rm-controls-enter` rejouée à la réinsertion par `@for`, § 6.8 a, § 9). À constater au
  test live de 15 ter. Proposition par défaut : **accepter** s'il n'est pas gênant ; sinon entrée
  au backlog (étape 18), sans nouveau correctif dans l'étape 13. À trancher par l'humain après
  observation ; ne bloque pas l'implémentation de 15 ter.

---

## 12. Journal d'implémentation

### 12.1 Écart constaté en 13a

- **`[aria-describedby]` du toggle « Réduire les animations »** : le plan (§ 6.3) prévoyait
  `systemReducedMotion() ? 'reduce-motion-hint' : null`. L'input `ariaDescribedby` de
  `MatSlideToggle` est typé `string` (`slide-toggle.d.ts:74`) : `null` est refusé par le
  compilateur de templates strict. Implémenté avec `''` : quand le réglage système n'est pas actif,
  l'attribut `aria-describedby` vaut `''` au lieu d'être absent. **Accepté par le reviewer** : un
  attribut vide ne référence aucun élément, sans effet pour les technologies d'assistance.

### 12.2 Points mineurs du reviewer 13a — passe unique de l'implementer

Décision de l'humain : traités par une passe unique d'`angular-implementer` (pas de boucle de
revue complète), avant le commit de 13a.

1. **`MotionService` : accès `localStorage` protégés** — `try/catch` autour de la lecture du cache
   au constructeur (`bootCache` → `false` en cas d'échec) et de l'écriture dans l'`effect`
   (échec ignoré : le profil reste la source de vérité). Cas : stockage désactivé, quota, mode
   privé restrictif. Spec : `getItem` / `setItem` qui lèvent ⇒ pas d'exception, état cohérent.
2. **Toggle resynchronisé si aucun profil n'est chargé** — `UserService.updateUser` retourne sans
   rien faire quand aucun profil n'existe (`userId === null`) : le toggle restait basculé alors que
   l'état effectif n'avait pas changé. Après l'appel, si `event.source.checked !==
   reducedMotion()`, resynchroniser `event.source.checked = reducedMotion()`. Spec : profil absent
   ⇒ toggle revenu à l'état effectif.
3. **`preferences-section.spec.ts` : ciblage du toggle** — remplacer l'accès par index (`[2]`) par
   une sélection par libellé (« Réduire les animations ») ou par attribut, pour que l'ajout d'un
   toggle ne casse pas les tests.

### 12.3 Écarts constatés en 13b — validés par l'humain (D19)

- **(a) État initial des modales de formulaire** : `translateY(32px) scale(0.92)` au lieu de
  `translateY(24px) scale(0.96)` prévu au § 6.5. Motif : le défaut Material est déjà
  `scale(0.8)` en 150 ms ; avec 24 px / 0.96, la différence avec l'ouverture par défaut n'était pas
  visible. **L'humain a jugé l'ouverture conforme.** § 6.5 mis à jour.
- **(b) Règle `.mdc-dialog--closing`** ajoutée au retour à `transform: none` (en plus de
  `.mdc-dialog--open`) : pendant la fermeture, la surface reste en place au lieu de repartir vers
  l'état initial (descente + rétrécissement) ; la sortie est un fondu seul. § 6.5 mis à jour.

### 12.4 Correction demandée par le reviewer 13b — à faire par l'implementer (tâche 8 bis)

Dans `src/styles/_motion.scss`, bloc des modales de formulaire :

1. **Supprimer** la surcharge `transition-duration: var(--motion-duration-medium)` sur
   `.mat-mdc-dialog-inner-container`.
   - À l'ouverture, elle est **inutile** : Material applique déjà
     `--mat-dialog-transition-duration` = `enterAnimationDuration` (250 ms via
     `FORM_DIALOG_ANIMATION`).
   - À la fermeture, elle est **nuisible** : elle allongeait le fondu à 250 ms alors que Material
     retire la modale du DOM au bout de `exitAnimationDuration` (75 ms) → le fondu est coupé à
     ~30 % et la modale **disparaît brutalement**.
2. **Corriger le commentaire** « fondu plus lent que le défaut Material (75 ms) » : 75 ms est la
   durée de **sortie** de Material (150 ms à l'entrée). Nouveau commentaire (§ 6.5) : « Modales de
   formulaire : montée + zoom à l'ouverture (250 ms via enterAnimationDuration) ; sortie laissée au
   défaut Material (fondu de 75 ms, exitAnimationDuration). »

Aucun autre fichier touché ; pas de nouveau test (CSS). Vérification : ouverture inchangée,
fermeture en fondu court sans coupure, en thème clair et sombre (§ 10, 13b).

### 12.5 Écart constaté en 13c — espacement « Mes catégories » (D22 → D23)

- **Plan initial (D22)** : `mat-list { margin-bottom: 0.5rem; }` dans `categories-section.scss`,
  pour un écart total supposé de 1rem (0.5rem + 8 px de padding MDC). Implémenté tel quel, mais
  **inefficace** : au test live, l'humain constate que le bouton « Nouvelle catégorie » reste collé
  à la dernière catégorie (« Admin »).
- **Cause** : la règle Material
  `.mat-mdc-card-content > :last-child:not(.mat-mdc-card-footer) { margin-bottom: 0 }`
  (spécificité 0,3,0) l'emporte sur `mat-list[_ngcontent-…]` (0,1,1) et annule la marge du dernier
  enfant de `mat-card-content`. L'écart réel est resté à 8 px (padding MDC de la liste).
- **Erreur d'analyse du plan** : seuls les styles de la liste (`.mdc-list`) avaient été vérifiés,
  pas ceux de `MatCard` ; le cas vide était supposé à 16 px alors que la marge basse de `.empty`
  est annulée par la même règle (écart réel 0 ; renvoyé au backlog, D25). Le contrôle DevTools
  prévu par D22 portait sur le padding de la liste, pas sur l'écart rendu.
- **Correction (D23)** : `mat-list { padding-bottom: 1rem; }` à la place de la marge (§ 6.10,
  tâche 9 ter). La mesure DevTools de l'écart rendu (16 px, identique à la card « Données ») devient
  un critère d'acceptation explicite (§ 10).

### 12.6 Écarts constatés en 13d — validés par l'humain et le reviewer (D24)

- **(a) Durées relevées** (retour de test live, **validé par l'humain**, D24) : entrée des
  contrôles ↑ / ↓ **500 ms** (`--motion-duration-emphasized` ; plan : 250 ms, `medium`), sortie
  **250 ms** (`--motion-duration-medium` ; plan : 150 ms, `short`), glissement de l'échange
  **500 ms** (`--motion-duration-emphasized` ; plan : 400 ms, `long`). Motif : aux durées du plan,
  l'élargissement des contrôles et le glissement n'étaient pas clairement perceptibles à vitesse
  normale. § 6.8 et § 10 mis à jour. La durée de sortie n'a plus d'objet depuis D26 (sortie
  immédiate).
- **(b) `class="chip-row"` combiné à `[class]="swapClass(...)"`** : Angular fusionne la classe
  statique et la liaison `[class]` ; la classe `chip-row` reste présente quelle que soit la valeur
  de `swapClass` (y compris `''`). Aucun conflit : l'alternative `[class.xxx]` par classe, prévue
  en repli au § 6.8, n'est pas nécessaire. **Validé.**
- **(c) `@keyframes` `rm-swap-*` et `rm-controls-*` hors du bloc gaté** de `_motion.scss`, comme
  les keyframes existantes (`rm-card-in`, `rm-theme-icon-in`, etc.). Sans effet sous réduction :
  seules les classes qui les référencent sont gatées. Le § 6.8 les présentait dans le bloc gaté ;
  corrigé. **Validé.** (Depuis D26, seule `rm-controls-expand` subsiste.)
- **(d) Correction demandée par le reviewer** : § 12.7.
- **(e) Renvoyé au backlog** : `lastMove` reste renseigné si la réduction des animations est
  activée **pendant** un glissement (la classe `rm-swap-*` perd son animation, `animationend`
  n'arrive jamais ; sans effet visible, état remis à `null` au prochain échange ou à la sortie du
  mode). Entrée déjà ajoutée à `docs/backlog.md` ; non traité en 13d.

### 12.7 Correction demandée par le reviewer 13d — implementer puis test-writer (tâche 15 bis)

1. **Commentaire faux dans `src/styles/_motion.scss`** (~l. 236, règle `.rm-swap-from-below`) :
   « la ligne cliquée passe au-dessus de sa voisine » est faux pour ↓, où c'est la **voisine**
   (classe `from-below`, elle monte) qui porte le `z-index: 1`, la ligne cliquée descendant avec
   `from-above`. Remplacer par un commentaire exact, par exemple : « la ligne qui monte passe
   au-dessus de celle qui descend (ligne cliquée pour ↑, voisine pour ↓) ». **Aucune règle
   modifiée** : le comportement (ligne montante au premier plan) est conservé. Par
   l'implementer.
2. **Trois cas prévus au § 8 et absents de `category-sidebar.spec.ts`**, ajoutés par le
   test-writer :
   - **Retrait de `.chip-controls` après « Terminer »** : entrer en mode, cliquer « Terminer »
     (ou `toggleDragMode()`), `whenStable` ⇒ plus aucun `.chip-controls` dans le DOM (TestBed sans
     moteur d'animation : retrait immédiat, aucune ligne bloquée). **À adapter en 15 ter (D26,
     option A)** : retirer la simulation d'`animationend` `rm-controls-leave` (boucle « Filet »),
     garder l'assertion directe `length === 0` après `whenStable` (§ 8).
   - **`aria-label` mis à jour après un échange** : en mode, ↑ sur l'index 1 ⇒ après rendu, le
     bouton ↑ de la ligne d'index 0 porte « Monter {nom de la catégorie déplacée} » et celui de la
     ligne d'index 1 « Monter {nom de la voisine} » (idem « Descendre »).
   - **Non-régression `filterToggled`** : clic sur un chip hors mode ⇒ `filterToggled` émis avec
     l'id de la catégorie ; en mode réorganisation ⇒ rien d'émis.

Vérification : `ng test` vert ; `npx prettier --write` puis `--check` sur `_motion.scss` et
`category-sidebar.spec.ts` ; `ng lint` 0 erreur.

### 12.8 Bug constaté en test live 13d — disparition d'une ligne après ↑ / ↓ (D26, tâche 15 ter)

**Constat de l'humain** : en mode « Réorganiser », après un clic sur ↑ ou ↓, la catégorie déplacée
**disparaît** de la liste des chips de la sidebar (qu'elle soit active ou estompée), alors qu'elle
reste affichée dans les cards du dashboard ; après un aller-retour par Paramètres, les chips
réapparaissent. Le glissement, le fondu actif / estompé et la sortie du mode sous réduction
fonctionnent.

**Ce que le constat établit déjà** : les données sont intactes (les cards du dashboard lisent le
même signal `categoryService.categories` ; le retour par Paramètres recrée le composant sans
toucher aux données et la ligne revient). Le problème est donc dans le **DOM / l'état de vue** de
`CategorySidebar`, pas dans l'ordre ni dans le contenu de la liste.

**Cause — établie par la lecture du code d'Angular 22.0.0**
(`node_modules/@angular/core/fesm2022/_debug_node-chunk.mjs`) :

1. **Un échange de voisines = détacher puis réinsérer une ligne.** `reconcile()` (~l. 14093)
   détecte l'échange de deux voisines et appelle `LiveCollection.swap()` (~l. 14061) : pour deux
   index adjacents, `detach(endIdx)` puis `attach(startIdx, …)`. La ligne qui **finit au-dessus**
   (cliquée pour ↑, voisine pour ↓) est détachée du DOM puis réinsérée ; l'autre ne bouge pas.
2. **Le détachement exécute les `animate.leave` des vues imbriquées.** `detach` →
   `removeViewFromDOM` → `applyToElementOrContainer` action 2 (~l. 4848) →
   `runLeaveAnimationsWithCallback` (~l. 4694). La ligne `.chip-row` elle-même n'a pas de sortie,
   mais `collectNestedViewAnimations` (~l. 4779) parcourt ses enfants, trouve le conteneur du
   `@if (isDragMode())` et **exécute** l'`animate.leave="rm-controls-leave"` de la vue `@if`
   (`collectAllViewLeaveAnimations`, ~l. 4797 → `runLeaveAnimations` / `animateLeaveClassRunner`,
   ~l. 13926–13996) : la classe `rm-controls-leave` est posée sur les contrôles de la ligne, puis
   une exécution différée est mise en file (`addToAnimationQueue`).
3. **À la fin de cette sortie, la ligne entière est retirée du DOM.** Le rappel de l'action 2
   (~l. 4853–4859) appelle `nativeRemoveNode` sur le nœud `.chip-row`, sauf si
   `reusedNodes.has(rNode)`. Or `reusedNodes` n'est alimenté que par `cancelLeavingNodes`
   (~l. 4196), appelé à la réinsertion (action 1, ~l. 4847), et uniquement pour les nœuds
   enregistrés dans `leavingNodes` — ce qui n'arrive (~l. 4849–4851) que si la vue **de la ligne**
   porte elle-même un `animate.leave` sur ce nœud. Ici l'animation est dans la vue `@if`
   imbriquée : la réinsertion n'annule rien, et la ligne, pourtant réinsérée à sa nouvelle place,
   est supprimée du DOM quand la sortie des contrôles se termine (250 ms + une frame, ou repli
   `setTimeout` à 300 ms). De même, `clearDetachAnimationList` (~l. 14535) ne protège que les
   animations de sortie de la vue de la ligne elle-même (`detachedLeaveAnimationFns`), vide ici.
4. **Angular garde la vue comme attachée** (LView toujours dans le conteneur) : seul le nœud DOM
   manque, d'où une ligne absente jusqu'à la recréation du composant (retour par Paramètres).
5. **Invisible en TestBed** : `areAnimationSupported` (~l. 4140) exige
   `document.documentElement.getAnimations`, absent de jsdom → `ɵɵanimateLeave` ne fait rien
   (~l. 13911) ; la spec et la revue ne pouvaient pas le détecter, et **aucun test ne peut le
   reproduire** (§ 8).

**Hypothèses examinées et écartées** (lecture du code) :

- *Écriture directe `categoryService.categories.set(...)` + input `categories`* : produit le bon
  ordre avec les mêmes objets ; `reorder()` retrie ensuite dans le même ordre (aucun nouveau
  déplacement). Données correctes (cards du dashboard à jour) → ne peut pas retirer un nœud.
- *`[class]` fusionné avec `class="chip-row"`* : au pire, perte de la mise en page flex de la
  ligne, pas sa disparition ; fusion déjà validée (D24 (b)).
- *`position: relative` / `z-index: 1` des classes `rm-swap-*`* : la ligne qui disparaît est
  justement celle qui porte `z-index: 1` (elle monte) → elle serait au-dessus, pas masquée ; les
  classes sont retirées à l'`animationend`.
- *`transition: background-color, opacity` sur `.mat-mdc-chip`* : transition vers les valeurs
  finales (opacité 0.4 au minimum) ; ne masque pas la ligne entière, contrôles compris.
- *Keyframes `rm-swap-*` sans `fill-mode`* : aucun état conservé après la fin.

**Non vérifié (pas d'accès navigateur) — prédictions à confirmer** :

- La lecture prédit que la ligne qui disparaît est toujours celle qui **monte** : la cliquée pour
  ↑ (conforme au constat), la **voisine** pour ↓. Si, pour ↓, c'est bien la ligne cliquée qui
  disparaît, l'explication du point 1 est à revoir sur ce sens — la correction D26 couvre les deux
  cas, puisqu'elle supprime toute sortie Angular de la ligne.
- Juste avant la disparition, les flèches de la ligne qui monte devraient se replier (classe
  `rm-controls-leave` posée par le point 2).
- Sous réduction des animations, le même bug devrait se produire (presque immédiatement) :
  `animate.leave` ne dépend pas de `MotionService` (seul le jeton Angular `ANIMATIONS_DISABLED`
  le désactive, non fourni) ; seule la durée change.
- Il n'a pas été vérifié s'il s'agit d'un bug connu, corrigé dans un correctif ultérieur
  d'Angular ; aucune mise à jour de dépendance n'est proposée.
- Après la correction, la classe statique `rm-controls-enter` devrait rejouer l'élargissement des
  contrôles sur la ligne réinsérée à chaque échange (effet jusqu'ici masqué par le bug) : à
  observer au test live (Q1, § 11).

**Correction retenue (D26, option A, validée par l'humain)** — retirer **uniquement**
`animate.leave="rm-controls-leave"` de `.chip-controls` : plus aucune sortie gérée par Angular sur
une vue imbriquée de la ligne, donc plus de retrait parasite de `.chip-row`. L'entrée animée
(`rm-controls-enter`), le glissement et le fondu actif / estompé sont conservés ; la sortie des
contrôles en fin de mode devient immédiate (assumé par l'humain). `.rm-controls-leave` et
`@keyframes rm-controls-collapse` sont supprimées de `_motion.scss` ; la durée de sortie D24
(250 ms) n'a plus d'objet.

Alternatives écartées : (1) **sortie pilotée par signal** (`controlsAnimation`,
`onControlsAnimationEnd`, `effect` de fin sous réduction, classe d'entrée retirée après
l'élargissement) — **rejetée par l'humain** : trop lourde pour un gain négligeable ;
(2) déplacer `animate.leave` sur la ligne elle-même — protégé en théorie par
`cancelLeavingNodes`, mais animerait la sortie de la ligne et non des contrôles, et reste
invérifiable en spec ; (3) contrôles toujours présents avec transition de largeur et `inert` —
change les specs existantes (« masque les boutons hors mode ») et ajoute de la gestion
d'accessibilité.

Fichiers : `category-sidebar.html`, `category-sidebar.spec.ts`, `_motion.scss`.
`category-sidebar.ts` et `category-sidebar.scss` inchangés. Tests : § 8 (D26). Critères : § 10
(13d — correction D26). Risques : § 9. Preuve : critère visuel humain uniquement.
