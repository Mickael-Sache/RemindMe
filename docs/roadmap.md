# RemindMe — Roadmap (tâches restantes)

> **Avancement** : étapes 1 à 14 terminées (dashboard, formulaires, CI/CD, calendrier, paramètres & profil, animations, adaptation mobile).
> **Prochaine étape** : Étape 15 — Mise en ligne & données de démo.

---

## Étape 11 — Vue Calendrier

- [x] Afficher un `MatCalendar` full-width
- [x] Ajouter une pastille de couleur pour les jours avec activités en retard (`calendar-day--overdue`)
- [x] Panneau latéral droit : liste des activités du jour sélectionné
- [x] Bouton « Marquer comme fait » depuis le panneau latéral
- [x] Logique `dateClass: MatCalendarCellClassFunction<Date>`
- [x] Personnalisation du calendrier de base `MatCalendar`
- [x] Panneau latéral : Changement de la liste des activités du jour en fonction du jour sélectionné (par-défaut à l'affichage le jour courant)
- [x] Panneau latéral : Au clic sur un événements programmé ouverture d'un modal avec les détails de l'évenement

> **Note** : la colorisation du calendrier projette désormais les occurrences futures du cycle de chaque activité (pas seulement la première échéance), avec une double limite (fenêtre de temps + nombre d'occurrences) pour éviter d'encombrer le calendrier sur les cycles très courts.

---

## Étape 12 — Paramètres & Profil

- [x] Formulaire de profil : nom, avatar (upload image ou emoji)
- [x] Toggle thème light/dark (lié à `ThemeService`)
- [x] Toggle notifications on/off (lié à `NotificationService.requestPermission()`)
- [x] Section « Mes catégories » : liste avec boutons éditer / supprimer
- [x] Suppression sur la card du dashboard la possibilité d'éditer une catégorie
- [x] Section « Données » : export JSON, import JSON, remise à zéro
- [x] Confirmation avant suppression ou reset (`ConfirmDialogComponent`)
- [x] Afficher l'avatar du profil dans le header (à la place de l'icône `account_circle`)

> **Note** : supprimer une catégorie utilisée supprime aussi ses activités, après confirmation indiquant leur nombre. L'import est validé avant toute écriture (format versionné, ancien format accepté ; sans profil → profil par défaut ; plusieurs profils → refusé). Indicateur de chargement (après 300 ms) pendant import et remise à zéro.

---

## Étape 13 — Animations & Micro-interactions

- [x] Animation d'entrée des cards dashboard (stagger 60ms)
- [x] Animation de validation « marquer comme fait » (coche + scale + fade)
- [x] Transition de route (fade entre les pages)
- [x] Animation d'ouverture des modales de formulaire
- [x] Fondu sur l'avatar du header lors de son changement (masque le bref passage à l'icône `account_circle` pendant une remise à zéro des données)

> **Note** : livrée en 4 sous-étapes (13a socle, 13b transitions, 13c micro-interactions, 13d réorganisation des catégories). Ajouts hors liste initiale : préférence « Réduire les animations » dans les Paramètres (stockée dans le profil, donc exportée/importée), animation de l'icône du bouton thème, animation de la réorganisation des catégories, espacements des cards et de « Mes catégories », `aria-label` des boutons ↑/↓. Aucun `@angular/animations` ni `animate.leave` : ce dernier faisait disparaître la ligne déplacée par `@for` (voir `docs/plans/etape-13-animations.md` § 12.8). Le plan et les points reportés sont dans `docs/plans/etape-13-animations.md` et `docs/backlog.md`.

---

## Étape 14 — Adaptation de l'interface pour utilisation d'autres appareils (mobile friendly)

- [x] 14.0 Outillage de revue visuelle : serveur MCP Playwright (`.mcp.json`, Chromium), jeu de données de démonstration (`docs/fixtures/demo-backup.json`, importé via la section Données), outils Playwright ajoutés au reviewer et section « Revue visuelle » dans `reviewer.md` (matrice de 12 captures : 3 pages × clair/sombre × bureau/mobile, plus l'arbre d'accessibilité) — la vérification visuelle humaine reste dans la définition de « terminé »
- [x] Adapter l'interface du dashboard pour l'utilisation mobile
- [x] Adapter l'interface du calendrier pour l'utilisation mobile
- [x] Adapter l'interface des paramètres utilisateurs pour l'utilisation mobile
- [x] Tests et validation

> **Note** : livrée en sous-étapes 14.0 à 14.5. Breakpoints partagés (`src/styles/_breakpoints.scss` : mobile ≤ 767 px, compact ≤ 1023 px). Hors liste initiale : modales bornées à la largeur de l'écran, filtre de catégories placé avant la grille, `aria-label` des boutons flottants, bouton « Fait » à 40 px en mobile, outillage de revue visuelle (Playwright). Validée sur iPhone 14 Pro Max, avec et sans réduction des animations. Le plan est dans `docs/plans/etape-14-mobile.md`, les points reportés dans `docs/backlog.md`.

---

## Étape 15 — Mise en ligne & données de démo

Objectif : une démo en ligne qu'un visiteur (recruteur) peut ouvrir et voir remplie en un clic, avant la PWA. Le site en HTTPS servira aussi à tester l'étape 16 (Service Worker, installation) sur un vrai téléphone.

**15a — Déploiement GitHub Pages** (configuration, voie rapide)

- [ ] Workflow GitHub Actions de déploiement sur GitHub Pages, déclenché sur `main` après lint, tests et build
- [ ] Build avec `--base-href /RemindMe/` (le site est servi sous `/RemindMe/`)
- [ ] Copier `index.html` en `404.html` dans le workflow (sinon un rafraîchissement sur `/RemindMe/calendar` renvoie une 404)
- [ ] Activer GitHub Pages dans les paramètres du repo (source : GitHub Actions) et vérifier le site en HTTPS
- [ ] Vérifier sur bureau et mobile : navigation, rafraîchissement d'une route, thèmes, import/export

**15b — Données de démo** (touche aux données, voie normale)

- [ ] Jeu de démo servi par l'application (copie de `docs/fixtures/demo-backup.json` dans `public/`, ou fichier dédié)
- [ ] Dates relatives au jour du chargement : le jeu actuel est figé autour du 14/12/2026, toutes les activités apparaîtraient en retard quelques semaines plus tard. Garder un mélange à jour / bientôt dû / en retard
- [ ] Bouton « Charger des données de démo » dans la section « Données » des Paramètres, réutilisant l'import validé existant
- [ ] Confirmation via `ConfirmDialog` si des données existent déjà (le chargement les remplace)
- [ ] La revue visuelle (`docs/fixtures/demo-backup.json` + `freeze-date.js`) reste inchangée et indépendante de cette démo
- [ ] Tests : décalage des dates, chargement sur base vide et sur base existante

**15c — Mise en avant**

- [ ] Renseigner l'URL du site dans la section About du repo (« Website »)
- [ ] Ajouter un lien « Démo en ligne » en tête des README FR et EN, avec une ligne d'explication (« Paramètres → Données → Charger des données de démo »)

> **Note** : pas de mention « installable / hors ligne » sur le site tant que l'étape 16 n'est pas terminée. L'état vide du dashboard (étape 18) pourra proposer le chargement de la démo.

---

## Étape 16 — PWA complète

- [ ] Configurer `ngsw-config.json` (cache assets, routes, Dexie)
- [ ] Personnaliser `manifest.webmanifest` (nom, couleur thème, icônes)
- [ ] Générer les icônes PWA 192×192 et 512×512 (`pwa-asset-generator`)
- [ ] Générer l'icône badge 72×72 (monochrome, notifications Android)
- [ ] Vérifier `navigator.storage.persist()` dans DevTools
- [ ] Tester l'installation Android (Chrome → « Ajouter à l'écran d'accueil »)
- [ ] Tester l'installation iOS (Safari → Partager → « Sur l'écran d'accueil »)
- [ ] Tester le mode offline (DevTools → Network → Offline)
- [ ] Vérifier les notifications au redémarrage de la PWA installée

---

## Étape 17 — Tests unitaires & Qualité

- [ ] Corriger toutes les erreurs ESLint restantes (`ng lint`)
- [ ] Ajouter `src/test-setup.ts` dans `tsconfig.spec.json` (supprimer le warning)
- [ ] Réduire le bundle initial sous le budget de `angular.json` (916 kB mesurés pour 500 kB autorisés au build prod de l'étape 12a)
- [ ] Tests unitaires `ActivityService` : add, markAsDone, getOverdue
- [ ] Tests unitaires `ReminderService` : daysUntilDue (passé, présent, futur)
- [ ] Tests unitaires `StorageService` : export/import JSON round-trip
- [ ] Vérifier les contrastes couleur WCAG AA (colourcontrast.cc)
- [ ] Ajouter `aria-label` sur tous les boutons sans texte visible
- [ ] `CategoryDialog` : afficher les erreurs Dexie via `MatSnackBar` et ajouter les `aria-label` manquants sur ses boutons icône
- [ ] Tester la navigation au clavier (Tab, Entrée, Échap sur les modales)
- [ ] Prendre la capture d'écran dashboard (`docs/screenshots/dashboard-dark.png`)
- [ ] Mettre à jour le README (retirer le placeholder de screenshot)

---

## Étape 18 — Améliorations suites retours d'utilisation

- [ ] Mettre à message sur le dashboard quand aucune activité n'a été créer avec rappel du bouton d'ajout d'une activité
- [ ] Colorisation dans le calendrier par catégorie pour les activités affichés (rappel vis à vis du calendrier)
- [ ] `CategoryDialog` : rendre visible l'icône sélectionnée dans le sélecteur d'icônes (aujourd'hui seul le halo du clic s'affiche, aucun état sélectionné identifiable, ni en thème clair ni en sombre)

---

## Étape 19 — Audit de simplification

- [ ] Audit de simplification du code une fois la roadmap terminée (réutilisation, code mort, lisibilité)
- [ ] `ConfirmDialog` : remplacer la `Promise` manuelle de `openConfirmDialog` par `firstValueFrom(ref.afterClosed())` (remarque de revue 12a)

---

## Rappel pipeline CI (actif depuis étape 10b)

Chaque push sur `main` ou `develop` déclenche :

1. `npm ci`
2. `ng lint`
3. `ng test --watch=false`
4. `ng build --configuration=production`
