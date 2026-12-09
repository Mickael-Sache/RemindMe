# RemindMe

PWA de rappels d'activités récurrentes (chaque activité a un cycle en jours et une date
de dernière réalisation). 100 % locale : pas de backend, données dans IndexedDB.

Roadmap : `docs/roadmap.md` — étapes 1 à 11 terminées, **reste 12 à 15**.

## Stack

- Angular <!-- TODO : version exacte via `ng version` --> — composants standalone, signals
- Angular Material (M3) + CDK
- Dexie.js (IndexedDB), base `RemindMeDB`
- @angular/pwa (Service Worker + manifest)
- Tests : Karma / Jasmine — Lint : angular-eslint + Prettier
- Poste de dev : Windows 11 (PowerShell). Utiliser `npx`, pas de scripts bash.

## Commandes

| But | Commande |
|---|---|
| Dev | `npx ng serve` |
| Lint | `npx ng lint` |
| Tests | `npx ng test --watch=false --browsers=ChromeHeadless` |
| Build prod | `npx ng build --configuration=production` |
| Tester le SW | `npx serve dist/remindme/browser` (après build prod) |

## Architecture

```
src/app/
  core/      db/app-db.ts, models/, services/   → singletons providedIn: 'root'
  features/  dashboard/, calendar/, settings/   → routes lazy-loaded
  shared/    composants, pipes, dialogs réutilisables
             (ReminderBadgeComponent, RelativeDatePipe, ConfirmDialogComponent)
  layout/    MainLayout, Header, Sidebar, BottomNav
```

Règles d'architecture :
- Un composant n'accède **jamais** à Dexie : il passe par un service de `core/services`.
- Les services exposent l'état en signal lecture seule (`.asReadonly()`) ;
  toute mutation passe par une méthode du service, qui met à jour IndexedDB **puis** le signal.
- Imports via les alias `@core/*`, `@features/*`, `@shared/*`, `@layout/*` (jamais `../../..`).
- Réutiliser l'existant de `shared/` avant de créer un nouveau composant.

## Conventions de code

- Nouveau code : `inject()`, `ChangeDetectionStrategy.OnPush`, `@if` / `@for` (avec `track`).
  Ne pas refactorer le code existant sans que ce soit demandé.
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
  (toggle), jamais au chargement. Reset et suppressions passent par `ConfirmDialogComponent`.
- **13 Animations** : vérifier d'abord si la version d'Angular déprécie `@angular/animations` ;
  si oui, utiliser `animate.enter` / `animate.leave` ou du CSS. Respecter
  `prefers-reduced-motion`.
- **14 PWA** : le SW est inactif sous `ng serve` — tester uniquement sur build prod.
  `ngsw-config.json` met en cache des requêtes HTTP, pas IndexedDB (Dexie est déjà local).
  Ne pas s'appuyer sur la Notification Triggers API (abandonnée).
- **15 Qualité** : tests prioritaires sur `ActivityService`, `ReminderService`,
  `StorageService` ; base Dexie supprimée/recréée entre chaque test.

## Workflow multi-agents

La session principale orchestre ; les agents sont dans `.claude/agents/`.

1. **angular-planner** → écrit le plan dans `docs/plans/etape-XX.md`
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
