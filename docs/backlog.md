# RemindMe — Backlog

Points mineurs relevés par le reviewer, que l'humain a choisi de reporter plutôt que de traiter
dans une passe de l'implementer. Chaque entrée indique l'étape où la traiter et son origine.
Une entrée traitée est cochée, avec la référence du commit.

---

## Étape 14 — Mobile

- [x] **Titres des cartes de la page Paramètres en style global** (traitée en 14.4, commit `c859f25`)
  `src/styles.scss` contient `.settings-page .mat-mdc-card-title h2 { margin: 0; font-size: 1.17rem; }`,
  contraire à la convention « styles dans le composant ». La règle ne fuit pas hors de la page.
  À trancher lors de la reprise des styles de la page Paramètres pour le mobile : déplacer dans le
  `.scss` des 4 sections (profil, préférences, catégories, données), via un mixin partagé
  (`src/styles/_mixins.scss`) pour éviter la duplication.
  *Origine : revue des modifications hors workflow, étape 12 (commit `a20f6df`).*

## Étape 15 — PWA

- [ ] **Bundle initial proche du seuil d'erreur du build**
  972,97 kB au build prod après la 14.1 (944,17 avant), pour une erreur à 1 MB dans
  `angular.json` : environ 27 kB de marge, alors que l'étape 15 enregistre le service worker. La
  hausse vient du provider global `MAT_DIALOG_DEFAULT_OPTIONS`, qui fait entrer le module dialog
  dans le bundle initial. À vérifier avant l'étape 15 : comparer la taille totale avant et après
  dans les stats du build, puis réduire le bundle (voir la tâche de budget de l'étape 16) ou
  ajuster le seuil.
  *Origine : revue 14.1.*

- [ ] **Marges de sécurité iOS non gérées (PWA installée)**
  `index.html` n'a pas `viewport-fit=cover` et la barre de navigation basse n'utilise pas
  `env(safe-area-inset-bottom)` : sur un iPhone, elle peut être gênée par la zone de l'indicateur
  d'accueil. À vérifier avec le test d'installation iOS de l'étape 15.
  *Origine : plan étape 14, constat hors périmètre.*

## Étape 16 — Qualité

- [ ] **Bottom-nav : nom accessible différent du texte visible (WCAG 2.5.3)**
  `bottom-nav.html` : `aria-label` « Tableau de bord » pour le texte « Accueil », « Paramètres » pour
  « Réglages ». La commande vocale ne reconnaît pas le texte affiché. Piste : retirer les
  `aria-label` ou les faire commencer par le texte visible.
  *Origine : plan étape 14, constat hors périmètre.*

- [ ] **`index.html` : `lang="en"` alors que l'interface est en français**
  Les lecteurs d'écran prononcent le texte avec des règles anglaises (WCAG 3.1.1). Passer à
  `lang="fr"`.
  *Origine : plan étape 14, constat hors périmètre.*

- [ ] **Focus perdu après déplacement d'une catégorie (mode « Réorganiser »)**
  `CategorySidebar` (`features/dashboard/components/category-sidebar/`) : après un clic sur ↑ / ↓,
  Angular déplace la ligne (`track category.id`) et le focus clavier peut être perdu ou rester sur
  un bouton qui n'est plus celui de la catégorie déplacée. Piste : remettre le focus sur le bouton
  cliqué (ou sur l'autre bouton s'il devient désactivé en bout de liste) et annoncer la nouvelle
  position via `LiveAnnouncer` (« {nom} déplacée en position N »). Les `aria-label` des boutons sont
  ajoutés en 13d. À traiter avec le test de navigation au clavier de l'étape 16.
  *Origine : plan étape 13, décision D16.*

- [ ] **Contraste des badges de catégorie sur fond neutre**
  `categories-section.scss` (`.category-item app-category-badge`, fond `var(--app-bg)`) :
  3 couleurs de la palette sont sous le seuil 3:1 (WCAG 1.4.11) — `#FB8C00` (2.17, thème clair),
  `#8E24AA` (2.57) et `#6D4C41` (2.38, thème sombre). Non bloquant : le nom de la catégorie est
  affiché à côté. À traiter avec la vérification globale des contrastes WCAG AA de l'étape 16
  (palette complète, deux thèmes).
  *Origine : revue des modifications hors workflow, étape 12 (commit `726fbbb`).*

- [ ] **Faux timers non vidés dans `data-section.spec.ts`**
  Le `describe('indicateur de chargement')` n'a pas de `afterEach(() => vi.runOnlyPendingTimers())`,
  contrairement au `describe('export')`. Aucun échec ni fuite constatés ; harmonisation à faire
  par test-writer.
  *Origine : revue des modifications hors workflow, étape 12 (commit `b12ebf0`).*

- [ ] **`calendar.spec.ts` : tests dépendants du fuseau horaire entre minuit et 1 h (heure locale UTC+1)**
  Le spec calcule « aujourd'hui » avec `new Date().toISOString().split('T')[0]` (date UTC) alors que
  l'application raisonne en date locale. Entre 00:00 et 01:00 en heure locale (UTC+1), la date UTC
  est celle de la veille : 8 tests échouent (colorisation par catégorie, `todayActivities`). Constaté
  le 2026-12-10 à 00:02 ; la suite passe en entier avec `TZ=UTC` (457 tests). Aucun lien avec
  l'étape 13. Piste : un helper de test qui formate la date locale (année, mois, jour locaux) à la
  place de `toISOString()`, ou des dates figées via `vi.setSystemTime`.
  *Origine : lancement des tests de la 13d, étape 13.*

- [ ] **Tests : configurer un fuseau horaire fixe**
  Rendre la suite indépendante du fuseau de la machine et de l'heure de lancement : fixer `TZ`
  (par exemple `UTC` ou `Europe/Paris`) pour `ng test`, dans `src/test-setup.ts` (avant tout usage
  de `Date`) ou dans le script de test, de façon identique en local et en CI. À faire avec la
  correction du spec du calendrier ci-dessus.
  *Origine : consigne « tests indépendants du fuseau horaire », bilan étape 13.*

- [ ] **« Marquer comme fait » enregistre la date de la veille juste après minuit**
  `ActivityService.markAsDone` calcule « aujourd'hui » avec `new Date().toISOString().split('T')[0]`
  (date UTC). En France, entre minuit et 1 h (2 h en été), la date enregistrée est celle de la
  veille : le bouton ne passe pas à « Réalisé » (`isDoneToday` faux) et la prochaine échéance est
  avancée d'un jour. Piste : formater la date locale (année, mois, jour) dans un helper partagé.
  *Origine : spec de la fixture, sous-étape 14.0 (constaté à la lecture du code, non testé).*

- [ ] **`ReminderService` lit les dates `YYYY-MM-DD` comme minuit UTC**
  `nextDueAt` et `isDoneToday` font `new Date(chaîne)` sur une date sans heure : à l'ouest de
  Greenwich, la date locale obtenue est celle de la veille (échéances avancées d'un jour,
  « réalisé aujourd'hui » faux). Aucun effet en France. Piste : analyser la chaîne en date locale,
  avec le même helper que l'entrée précédente ; vérifier aussi `calendar.ts` et les pipes de date.
  `demo-fixture.spec.ts` contourne le défaut (dates converties à midi local) : à revoir avec la
  correction.
  *Origine : spec de la fixture, sous-étape 14.0.*

- [ ] **Calendrier : libellés Material en anglais**
  Les boutons du `MatCalendar` ont des noms accessibles en anglais (« Previous month »), alors que
  l'interface est en français. Piste : fournir un `MatDatepickerIntl` traduit.
  *Origine : répétition à blanc de la revue visuelle, sous-étape 14.0.*

- [ ] **Badge de rappel : « En retard de (40 j) » mal formulé**
  `reminder-badge.ts` (~l. 28) : les parenthèses coupent la phrase. Piste : « En retard de 40 j ».
  *Origine : répétition à blanc de la revue visuelle, sous-étape 14.0.*

- [ ] **Header : zone cliquable du champ « Rechercher » limitée à la saisie**
  `header.html` (~l. 8) : le cadre `.search-bar` est un `div`, un clic sur l'icône ou les marges ne
  donne pas le focus ; la cible mesurée fait 422 × 18 px en bureau. Piste : remplacer le `div` par
  un `label` (en gardant `role="search"` sur un conteneur). Défaut antérieur à l'étape 14.
  *Origine : essai du script de mesure de la revue visuelle, après la revue 14.1.*

- [ ] **Chips de filtre par catégorie inaccessibles au clavier**
  `category-sidebar.html` (~l. 34-41) : les `mat-chip` n'ont qu'un `(click)`. Elles ne sont ni
  focusables ni annoncées comme boutons, et leur état sélectionné n'est pas exposé : on ne peut pas
  filtrer sans souris ni toucher (WCAG 2.1.1 et 4.1.2). Environ 24 px de haut en mobile. Piste :
  `mat-chip-listbox` / `mat-chip-option`, ou des boutons avec `aria-pressed`. À traiter avec le test
  de navigation au clavier de l'étape 16. Défaut antérieur à l'étape 14.
  *Origine : revue 14.2.*

- [ ] **Erreur console `AbortError` au changement de page quand les animations sont réduites**
  `app.config.ts` (~l. 36) : `transition.skipTransition()` provoque
  « AbortError: Transition was skipped » en console lors d'une navigation interne avec « Réduire les
  animations » activé. Aucun effet visible constaté. Piste : intercepter le rejet de la promesse de
  la transition (probablement `transition.ready`, à confirmer). Défaut issu de l'étape 13.
  *Origine : contrôle visuel de la sous-étape 14.2.*

- [ ] **Calendrier : la pastille de retard chevauche le numéro du jour à 1024 px**
  `calendar.scss` (~l. 92-93, `top/right: 10px` hors mobile) : environ 1 px de chevauchement sur le
  « 14 ». Non corrigé en 14.3, qui devait laisser le rendu bureau inchangé. Piste : rapprocher la
  pastille du coin, comme en mobile (4 px). Défaut antérieur à l'étape 14.
  *Origine : revue 14.3.*

- [ ] **Titres de page absents et calendrier décalé en mobile**
  Seuls les Paramètres ont un titre de page `h1` ; le dashboard et le calendrier n'en ont pas
  (repère de navigation pour les lecteurs d'écran). En mobile, le calendrier commence 39 px plus bas
  que les autres pages, à cause de l'en-tête du `MatCalendar`.
  *Origine : validation visuelle 14.5.*

- [ ] **Dashboard mobile : cibles tactiles sous 48 px**
  Mesuré à 390 × 844 : boutons du header 32 × 32, logo 24 × 24, « Réorganiser » et les boutons
  « Ajouter » des cartes de catégorie (`activity-grid.html`) à 32 px de haut. Toutes respectent le
  minimum de 24 px. À trancher : si « Ajouter » est une action principale, il doit faire au moins
  40 px de haut.
  *Origine : test à blanc de la revue visuelle sur le dashboard, après l'étape 14.*

## Étape 17 — Retours d'usage

- [ ] **Animation de validation au calendrier**
  Dans `DayActivitiesPanel`, la card validée sort aussitôt de la liste du jour (prochaine échéance
  ≥ demain) : l'animation « marquer comme fait » n'y est pas visible. Piste : `animate.leave`
  (fondu de sortie) sur les cards du panneau.
  *Origine : plan étape 13, décision D3.*

## Étape 18 — Audit de simplification

- [ ] **Avertissements Angular NG0956 au chargement des Paramètres**
  4 avertissements en console (`track` par identité qui recrée le DOM d'une liste d'un élément) au
  chargement de `/settings`. La liste en cause n'est pas identifiée ; aucun effet visible constaté.
  *Origine : répétition à blanc de la revue visuelle, sous-étape 14.0.*

- [ ] **`ActivityFeed` : composant vide et non utilisé**
  `features/dashboard/components/activity-feed/` : classe vide, jamais référencée. À supprimer lors
  de l'audit de simplification.
  *Origine : plan étape 14, constat hors périmètre.*

- [ ] **`CategorySidebar` : mutation directe du signal du service et erreur de `reorder()` ignorée**
  `moveCategoryUp/Down` font `categoryService.categories.set(...)` depuis le composant (signal
  public modifiable, contraire à la règle « toute mutation passe par une méthode du service, qui
  met à jour IndexedDB **puis** le signal ») puis `await reorder()` sans `try/catch` ni
  `MatSnackBar` : en cas d'échec Dexie, l'ordre affiché diverge de la base sans message. Piste :
  exposer `categories` en `.asReadonly()`, déplacer la mise à jour (optimiste avec retour arrière,
  ou après écriture) dans une méthode de `CategoryService`, et afficher l'erreur. Vérifier les
  autres écritures directes du signal dans l'app.
  *Origine : plan étape 13, décision D17.*

- [ ] **Nettoyage de la spec `preferences-section.spec.ts` et d'un commentaire (13a)**
  `preferences-section.spec.ts` (~l. 410) : `currentUser.set(null)` est inutile, le mock de
  `MotionService` ne lit pas `currentUser` ; le test passe parce que le mock de
  `setUserReducedMotion` ne modifie pas `userReduced`. Supprimer la ligne ou la commenter.
  `preferences-section.ts` (~l. 48) : le commentaire de la resynchronisation du toggle ne cite que
  le cas « aucun profil » alors que la condition couvre tout écart entre le toggle et l'état
  effectif (`reducedMotion()`) ; le reformuler. À traiter lors d'une étape de nettoyage /
  optimisation, quand les fonctionnalités auront atteint une certaine maturité.
  *Origine : revue de la passe mineure 13a, étape 13.*

- [ ] **`ActivityCard` : classe `rm-card-complete` qui reste posée si la réduction des animations est activée pendant l'animation (13c)**
  `activity-card.ts` (~l. 46) : si l'utilisateur active « Réduire les animations » pendant
  l'animation « Fait », la règle CSS disparaît et `animationend` ne se déclenche jamais ;
  `justCompleted` reste à `true`. Si les animations sont réactivées plus tard, le halo se rejoue hors
  contexte. Cas très marginal. Piste : remettre `justCompleted` à `false` quand
  `MotionService.reducedMotion()` passe à `true`. À traiter lors d'une étape de nettoyage /
  optimisation.
  *Origine : revue 13c, étape 13.*

- [ ] **`activity-grid.spec.ts` : `afterEach` Dexie inutile (13c)**
  Le `afterEach` qui supprime puis rouvre la base Dexie (~l. 45-48) ne sert à rien : ce spec
  n'utilise pas Dexie. Sans effet sur les résultats. À supprimer lors d'une étape de nettoyage.
  *Origine : revue 13c, étape 13.*

- [ ] **Paramètres > « Mes catégories » : liste vide sans écart avant « Nouvelle catégorie » (13c)**
  `categories-section.scss` : Material annule la marge basse du dernier enfant de
  `mat-card-content` (`.mat-mdc-card-content > :last-child:not(.mat-mdc-card-footer)`), ce qui
  concerne aussi le texte « Aucune catégorie. » quand la liste est vide : il touche sans doute le
  bouton (écart 0, à confirmer à l'écran). La correction D23 (`mat-list { padding-bottom: 1rem }`)
  ne couvre que la liste non vide. Piste : écart unique de 16 px pour les deux cas, avec
  `mat-card-actions { padding: 1rem }` et `mat-list { padding-bottom: 0 }`. À traiter lors d'une
  étape de nettoyage / optimisation.
  *Origine : plan étape 13, question Q1 de D23 (option backlog choisie par l'humain).*

- [ ] **`CategorySidebar` : `lastMove` conservé si la réduction des animations est activée pendant un glissement (13d)**
  `category-sidebar.ts` : si « Réduire les animations » est activé pendant un glissement,
  `animationend` ne se déclenche jamais et `lastMove` garde sa valeur jusqu'au prochain
  `toggleDragMode`. Sans effet visible tant que la réduction reste active (le CSS est gaté), mais
  l'état reste périmé. Même famille que l'entrée `ActivityCard` / `rm-card-complete` (13c) : à
  traiter ensemble, par exemple en remettant l'état à zéro quand `MotionService.reducedMotion()`
  passe à `true`. À traiter lors d'une étape de nettoyage / optimisation.
  *Origine : revue 13d, étape 13.*
