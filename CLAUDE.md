# RemindMe

PWA de rappels d'activités récurrentes (chaque activité a un cycle en jours et une date
de dernière réalisation). 100 % locale : pas de backend, données dans IndexedDB.

Roadmap : `docs/roadmap.md` — étapes 1 à 11 terminées, **reste 12 à 18**.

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
  layout/    MainLayout, Header, Sidebar, BottomNav
```

Services de `core/services` : Activity, Category, Notification, Reminder, Storage, Theme, User.
Nommage Angular 20+ : classes sans suffixe `Component` (`ConfirmDialog` dans `confirm-dialog.ts`).

Règles d'architecture :
- Un composant n'accède **jamais** à Dexie : il passe par un service de `core/services`.
- Les services exposent l'état en signal lecture seule (`.asReadonly()`) ;
  toute mutation passe par une méthode du service, qui met à jour IndexedDB **puis** le signal.
- Imports via les alias `@core/*`, `@features/*`, `@shared/*`, `@layout/*` (jamais `../../..`).
- Réutiliser l'existant de `shared/` avant de créer un nouveau composant.

## Conventions de code

- Nouveau code : `inject()`, `@if` / `@for` (avec `track`).
  Ne pas préciser `changeDetection` (OnPush par défaut en Angular 22) ;
  ne jamais utiliser `ChangeDetectionStrategy.Eager`.
  Ne pas refactorer le code existant sans que ce soit demandé.
- App zoneless : pas de `NgZone` ni de `zone.js` ; l'état réactif passe par les signals.
- Reactive Forms typés. Pas de `any`.
- Appels Dexie toujours `await`és, erreurs captées et affichées via `MatSnackBar`.
- Textes UI en français, dates en `fr-FR`.
- Accessibilité : `aria-label` sur tout bouton icône, Échap ferme les dialogs,
  contraste WCAG AA.
- Ne pas ajouter de dépendance npm sans le signaler explicitement dans le résumé.

## Données (Dexie)

- Changement de schéma = nouvelle `this.version(n + 1)` avec `.upgrade()` si besoin.
  Ne **jamais** modifier une version déjà publiée.
- `exportToJson` / `importFromJson` doivent rester compatibles (round-trip sans perte).
  Un import est validé (structure + types) **avant** toute écriture en base.

## Points d'attention des étapes restantes

- **12 Paramètres** : `Notification.requestPermission()` uniquement suite à un clic
  (toggle), jamais au chargement. Reset et suppressions passent par `ConfirmDialog`.
  Le plan doit traiter :
  - la validation (structure + types) dans `StorageService.importFromJson`, absente aujourd'hui ;
  - l'implémentation de `ConfirmDialog` (actuellement une coquille vide) ;
  - `StorageService.clearAll()`, qui doit aussi vider la table `users`.
- **13 Animations** : `@angular/animations` n'est pas installé — utiliser `animate.enter` /
  `animate.leave` natifs ou du CSS. Respecter `prefers-reduced-motion`.
- **14 Mobile** : adapter le dashboard, le calendrier et les paramètres à l'usage mobile.
- **15 PWA** : enregistrer `provideServiceWorker` (commenté dans `app.config.ts`).
  Le SW est inactif sous `ng serve` — tester uniquement sur build prod.
  `ngsw-config.json` met en cache des requêtes HTTP, pas IndexedDB (Dexie est déjà local).
  Ne pas s'appuyer sur la Notification Triggers API (abandonnée).
- **16 Qualité** : tests prioritaires sur `ActivityService`, `ReminderService`,
  `StorageService` ; base Dexie (fake-indexeddb) supprimée/recréée entre chaque test.
- **17 Retours d'usage** : message d'état vide sur le dashboard (rappel du bouton d'ajout),
  colorisation du calendrier par catégorie.

## Workflow multi-agents

La session principale orchestre ; les agents sont dans `.claude/agents/`.

1. **angular-planner** → écrit le plan dans `docs/plans/etape-XX-nom.md`
   (fichiers touchés, signatures, risques, critères d'acceptation).
2. **STOP : validation humaine du plan.**
3. **angular-implementer** → implémente le plan validé.
4. **test-writer** → tests de la logique ajoutée.
5. **reviewer** → liste bloquant / mineur. Si bloquants : retour en 3, 2 boucles max,
   puis demander à l'humain.
6. Vérifier la définition de « terminé », puis proposer le message de commit
   et la mise à jour de `docs/roadmap.md`.

Règles :
- Un seul agent modifie des fichiers à la fois.
- Chaque délégation précise : l'étape, le chemin du plan, les fichiers concernés,
  le critère de fin.
- Chaque agent rend un résumé de 15 lignes max (fichiers modifiés, décisions, points ouverts).

## Définition de « terminé »

- [ ] `ng lint` : 0 erreur
- [ ] `ng test` : vert
- [ ] `ng build --configuration=production` : OK
- [ ] reviewer : aucun point bloquant
- [ ] mise à jour de la roadmap proposée

## Git

- Branche `feature/etape-XX-nom` créée depuis `develop` ; PR vers `develop`.
- Messages au format Conventional Commits (`feat(settings): …`).
