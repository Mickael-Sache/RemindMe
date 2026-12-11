# RemindMe

PWA de rappels d'activités récurrentes (chaque activité a un cycle en jours et une date
de dernière réalisation). 100 % locale : pas de backend, données dans IndexedDB.

Roadmap : `docs/roadmap.md` — étapes 1 à 14 terminées, **reste 15 à 19**.

## Stack

- Angular 22.0 (CLI 22.0, Material 22.0, TypeScript 6.0) — composants standalone, signals,
  application **zoneless** (`provideZonelessChangeDetection`, pas de zone.js)
- Angular Material (M3) + CDK
- Dexie.js 4.4 (IndexedDB), base `RemindMeDB` (classe `AppDatabase`, instance `remindmeDB`
  dans `core/db/app-db.ts`)
- @angular/pwa (`ngsw-config.json` + manifest) — SW **pas encore enregistré**
  (`provideServiceWorker` commenté dans `app.config.ts`)
- Tests : Vitest 4 via `@angular/build:unit-test` (jsdom + fake-indexeddb,
  setup `src/test-setup.ts`) — Lint : angular-eslint + Prettier
- Poste de dev : Windows 11 (PowerShell). Utiliser `npx`, pas de scripts bash.

## Commandes

| But | Commande |
|---|---|
| Dev | `npx ng serve` |
| Lint | `npx ng lint` |
| Tests | `npx ng test --watch=false` |
| Format | `npx prettier --write <fichiers>` |
| Build prod | `npx ng build --configuration=production` |
| Tester le SW | `npx serve dist/remindme/browser` (après build prod) |

Fins de ligne : LF partout (`.prettierrc` + `.gitattributes`). Après toute modification,
`npx prettier --write <fichiers>`, puis `npx prettier --check <fichiers>` avant de rendre la main.
Ne pas éditer de fichiers via des scripts Python/PowerShell qui écrivent en CRLF.

## Architecture

```
src/app/
  core/      db/app-db.ts, models/, services/   → singletons providedIn: 'root'
  features/  dashboard/, calendar/, settings/   → routes lazy-loaded
             (sous-composants dans features/*/components/)
  shared/    components/ : ActivityCard, ActivityDialog, CategoryBadge, CategoryDialog,
                           ConfirmDialog, EmptyState, ReminderBadge
             pipes/      : DaysUntilPipe, RelativeDatePipe
             directives/ : LongPress
             animations/ : constantes de config d'animation partagées (ex. FORM_DIALOG_ANIMATION,
                           étape 13)
  layout/    MainLayout, Header, Sidebar, BottomNav
```

Services de `core/services` : Activity, Category, Motion (étape 13), Notification, Reminder, Storage,
Theme, User.
Nommage Angular 20+ : classes sans suffixe `Component` (`ConfirmDialog` dans `confirm-dialog.ts`).

Règles d'architecture :
- Un composant n'accède **jamais** à Dexie : il passe par un service de `core/services`.
- Les services exposent l'état en signal lecture seule (`.asReadonly()`) ;
  toute mutation passe par une méthode du service, qui met à jour IndexedDB **puis** le signal.
- Composants aussi : un signal d'état interne est privé et exposé via `.asReadonly()`.
  Une méthode publique réservée à un autre service porte un JSDoc « réservée à X ».
- Imports via les alias `@core/*`, `@features/*`, `@shared/*`, `@layout/*` (jamais `../../..`).
- Réutiliser l'existant de `shared/` avant de créer un nouveau composant.

## Conventions de code

- Nouveau code : `inject()`, `@if` / `@for` (avec `track`).
  Ne pas préciser `changeDetection` (OnPush par défaut en Angular 22) ;
  ne jamais utiliser `ChangeDetectionStrategy.Eager`.
  Ne pas refactorer le code existant sans que ce soit demandé.
- App zoneless : pas de `NgZone` ni de `zone.js` ; l'état réactif passe par les signals.
- Pas d'`animate.leave` sous un `@for` déplaçable : Angular supprime la ligne déplacée à la fin
  de la sortie (bug étape 13d).
- Un état piloté par `animationend` est remis à zéro quand la réduction des mouvements est
  activée (`MotionService.reducedMotion()`).
- Toute API du navigateur qui peut échouer (`localStorage`, `Notification`, `FileReader`)
  est sous `try/catch`.
- Reactive Forms typés. Pas de `any`.
- Appels Dexie toujours `await`és, erreurs captées et affichées via `MatSnackBar`.
- Textes UI en français, dates en `fr-FR`.
- Accessibilité : `aria-label` sur tout bouton icône, Échap ferme les dialogs,
  contraste WCAG AA.
- En mobile, toute cible fait au moins 24 × 24 px, et au moins 40 px de haut pour une action
  principale.
- Suppressions et reset passent toujours par `ConfirmDialog` (`openConfirmDialog`).
- `Notification.requestPermission()` uniquement suite à un clic, jamais au chargement.
- Ne pas ajouter de dépendance npm sans le signaler explicitement dans le résumé.

## Données (Dexie)

- Changement de schéma = nouvelle `this.version(n + 1)` avec `.upgrade()` si besoin.
  Ne **jamais** modifier une version déjà publiée.
- `exportToJson` / `importFromJson` doivent rester compatibles (round-trip sans perte).
  Un import est validé (structure + types) **avant** toute écriture en base.
- Une règle de validation (longueur, bornes, entier, champ optionnel) est identique dans le
  formulaire, le service et `backup-validator` : en modifier une = vérifier les deux autres.
  Les longueurs se mesurent sur la valeur trimée.
- Ne pas utiliser `orderBy(champ)` sur un champ optionnel (Dexie ignore les enregistrements
  sans la clé) : `toArray()` puis tri en mémoire.

## Points d'attention des étapes restantes

- **16 PWA** : enregistrer `provideServiceWorker` (commenté dans `app.config.ts`).
  Le SW est inactif sous `ng serve` — tester uniquement sur build prod.
  `ngsw-config.json` met en cache des requêtes HTTP, pas IndexedDB (Dexie est déjà local).
  Ne pas s'appuyer sur la Notification Triggers API (abandonnée).
- **17 Qualité** : tests prioritaires sur `ActivityService`, `ReminderService`,
  `StorageService` ; base Dexie (fake-indexeddb) supprimée/recréée entre chaque test.
- **18 Retours d'usage** : message d'état vide sur le dashboard (rappel du bouton d'ajout),
  colorisation du calendrier par catégorie.
- **19 Audit de simplification** : une fois la roadmap terminée ; ne pas simplifier avant.

## Workflow multi-agents

La session principale orchestre ; les agents sont dans `.claude/agents/`.

1. **angular-planner** → écrit le plan dans `docs/plans/etape-XX-nom.md`
   (fichiers touchés, signatures, risques, critères d'acceptation).
2. **STOP : validation humaine du plan.**
3. **angular-implementer** → implémente le plan validé.
4. **test-writer** → tests de la logique ajoutée.
5. **reviewer** (relecture du code) → liste bloquant / mineur.
6. **visual-reviewer** (revue visuelle : tailles, mises en page, clair/sombre, bureau/mobile)
   → liste bloquant / mineur. Bloquants en 5 ou 6 : retour en 3, 2 boucles max, puis demander
   à l'humain.
7. Vérifier la définition de « terminé », puis proposer le message de commit
   et la mise à jour de `docs/roadmap.md`.

Règles :
- Un seul agent modifie des fichiers à la fois.
- Chaque délégation précise : l'étape, le chemin du plan, les fichiers concernés,
  le critère de fin.
- Chaque agent rend un résumé de 15 lignes max (fichiers modifiés, décisions, points ouverts).
- La session principale orchestre et ne modifie ni le code, ni les tests, ni les styles.
  Exception : elle peut modifier la doc de pilotage (`CLAUDE.md`, `docs/roadmap.md`,
  `docs/backlog.md`) sur décision explicite de l'humain, et faire des diagnostics en lecture
  et en exécution. Rien d'autre.
- Deux voies :
  - **Voie normale** (nouvelle fonctionnalité, logique, service, schéma Dexie, plusieurs
    composants) : planner, validation, implementer, test-writer, reviewer puis visual-reviewer
    (pipeline ci-dessus).
  - **Voie rapide** (retouche visuelle ou correction locale : styles ou template, 3 fichiers
    maximum, sans logique ni données) : angular-implementer directement, avec une consigne
    courte, puis visual-reviewer seul (plus reviewer si du TypeScript a été modifié), puis
    vérification visuelle humaine. Ni planner ni test-writer.
  - En cas de doute sur la voie, demande à l'humain avant de lancer un agent.
- Le planner est lancé une fois par étape ou sous-étape. Les retouches du plan sont regroupées
  en une seule passe, en reprenant le planner existant plutôt qu'en lancer un nouveau.
- Seuls les points bloquants déclenchent une boucle de correction. Les mineurs sont présentés
  à l'humain, qui décide : une passe unique de l'implementer, ou un ajout à `docs/backlog.md`.
- Annonce clairement le début et la fin de chaque agent qui modifie des fichiers. Aucun commit
  humain entre les deux. Le commit d'une sous-étape suit le verdict OK des revues.
- Un critère d'acceptation du plan non tenu est un point bloquant.
- Tout code modifié après un verdict repasse en revue ciblée avant commit.
- La session principale ne fait plus de vérification visuelle elle-même.

## Définition de « terminé »

- [ ] `ng lint` : 0 erreur
- [ ] `ng test` : vert
- [ ] `ng build --configuration=production` : OK
- [ ] reviewer et visual-reviewer (selon la voie) : aucun point bloquant
- [ ] vérification visuelle par l'humain (`ng serve`), en thème clair et sombre.
      Pour toute animation, elle est **bloquante** : jsdom n'exécute ni CSS ni animations
- [ ] mise à jour de la roadmap proposée

## Git

- Branche `feature/etape-XX-nom` créée depuis `develop` ; PR vers `develop`.
- Messages au format Conventional Commits (`feat(settings): …`).
