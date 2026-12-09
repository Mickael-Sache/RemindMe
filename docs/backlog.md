# RemindMe — Backlog

Points mineurs relevés par le reviewer, que l'humain a choisi de reporter plutôt que de traiter
dans une passe de l'implementer. Chaque entrée indique l'étape où la traiter et son origine.
Une entrée traitée est cochée, avec la référence du commit.

---

## Étape 14 — Mobile

- [ ] **Titres des cartes de la page Paramètres en style global**
  `src/styles.scss` contient `.settings-page .mat-mdc-card-title h2 { margin: 0; font-size: 1.17rem; }`,
  contraire à la convention « styles dans le composant ». La règle ne fuit pas hors de la page.
  À trancher lors de la reprise des styles de la page Paramètres pour le mobile : déplacer dans le
  `.scss` des 4 sections (profil, préférences, catégories, données), via un mixin partagé
  (`src/styles/_mixins.scss`) pour éviter la duplication.
  *Origine : revue des modifications hors workflow, étape 12 (commit `a20f6df`).*

## Étape 16 — Qualité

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

## Étape 18 — Audit de simplification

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
