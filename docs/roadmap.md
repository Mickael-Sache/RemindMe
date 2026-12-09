# 04 — Roadmap du projet RemindMe

> **Table des matières complète** de toutes les étapes de réalisation, du setup jusqu'à la PWA finale. Chaque étape est conçue pour être abordée dans une conversation dédiée.
>
> **Mis à jour** : stockage IndexedDB/Dexie.js + NotificationService intégré en Phase 3.

---

## Vue d'ensemble

```
Phase 1 — Setup & Fondations          (étapes 1 à 4)
Phase 2 — Layout & Navigation          (étapes 5 à 6)
Phase 3 — Core & Services              (étapes 7 à 8)
Phase 4 — Features principales         (étapes 9 à 12)
Phase 5 — Qualité & Finitions          (étapes 13 à 15)
```

---

## PHASE 1 — Setup & Fondations

### Étape 1 — Environnement Windows 11

**Référence** : `01-environment-setup.md`

- [x] Installation Node.js LTS
- [x] Installation Git pour Windows
- [x] Installation Visual Studio Code + extensions
- [x] Installation Angular CLI (`npm install -g @angular/cli`)
- [x] Vérification de l'environnement (`ng version`)

**Commande clé** :
```powershell
ng version   # Doit afficher Angular CLI sans erreur
```

---

### Étape 2 — Initialisation du projet Angular

**Référence** : `02-github-setup.md` (section 2)

- [x] `ng new remindme` avec SCSS et sans SSR
- [x] `ng add @angular/material` (thème Custom, typography Yes, animations Yes)
- [x] `ng add @angular/pwa`
- [x] `npm install dexie` (stockage IndexedDB)
- [x] Vérification du build initial (`ng serve`)
- [x] Premier commit Git

**Résultat attendu** : app Angular vide accessible sur `http://localhost:4200`

---

### Étape 3 — Configuration du projet

- [x] Créer `.vscode/settings.json` et `.vscode/extensions.json`
- [x] Configurer ESLint (`ng add @angular-eslint/schematics`)
- [x] Configurer Prettier (`.prettierrc`)
- [x] Mettre en place la structure de dossiers (`core/`, `features/`, `shared/`, `layout/`)
- [x] Configurer les alias de chemins dans `tsconfig.json` :
  ```json
  "paths": {
    "@core/*":     ["src/app/core/*"],
    "@features/*": ["src/app/features/*"],
    "@shared/*":   ["src/app/shared/*"],
    "@layout/*":   ["src/app/layout/*"]
  }
  ```

---

### Étape 4 — Connexion GitHub

**Référence** : `02-github-setup.md` (sections 1, 3, 4)

- [x] Configurer l'authentification GitHub (token ou SSH)
- [x] `git remote add origin <URL>`
- [x] `git push -u origin main`
- [x] Créer la branche `develop`
- [x] Configurer la branche par défaut sur GitHub

---

## PHASE 2 — Layout & Navigation

### Étape 5 — Système de thèmes (light/dark)

**Concepts Angular abordés** : Services, `@Injectable`, `signal()`, CSS Custom Properties, `document.body.classList`

- [x] Créer `ThemeService` avec `signal<'light' | 'dark'>`
- [x] Définir les thèmes Angular Material M3 dans `styles/_themes.scss`
- [x] Définir les variables CSS (`--app-bg`, `--card-bg`, `--text-primary`, etc.)
- [x] Appliquer le thème au démarrage depuis `AppComponent` (lecture préférence système)
- [x] Tester le basculement manuel light ↔ dark

**Concepts clés** :
> `@Injectable({ providedIn: 'root' })` — le service est un singleton global
> `signal()` — état réactif moderne Angular, sans RxJS pour les cas simples

---

### Étape 6 — Layout principal & Navigation

**Concepts Angular abordés** : Standalone Components, `RouterOutlet`, `@Input`, `BreakpointObserver` (CDK)

- [x] Créer `MainLayoutComponent` (shell desktop : sidebar + zone contenu)
- [x] Créer `HeaderComponent` (logo, barre de recherche, avatar, bouton thème, badge notifications)
- [x] Créer `SidebarComponent` (liens de navigation desktop)
- [x] Créer `BottomNavComponent` (navigation mobile, visible < 768px)
- [x] Configurer `app.routes.ts` avec lazy loading
- [x] Implémenter le responsive : sidebar visible desktop, bottom-nav visible mobile
- [x] Tester la navigation entre les routes vides (dashboard, calendar, settings)

**Breakpoints via CDK** :
```typescript
// BreakpointObserver est injecté comme un service Angular standard
constructor(private breakpointObserver: BreakpointObserver) {}

isMobile$ = this.breakpointObserver
  .observe('(max-width: 767px)')
  .pipe(map(result => result.matches));
```

---

## PHASE 3 — Core & Services

### Étape 7 — Modèles et base de données Dexie

**Concepts abordés** : Interfaces TypeScript, IndexedDB, Dexie.js, async/await, `navigator.storage`

- [x] Créer les interfaces `Category`, `Activity`, `User`
- [x] Créer `core/db/app-db.ts` (classe AppDatabase étendant Dexie, définition des tables et index)
- [x] Créer `StorageService` (initializeDefaults, exportToJson, importFromJson, clearAll)
- [x] Initialiser les 6 catégories par défaut au premier lancement
- [x] Activer la persistance renforcée (`navigator.storage.persist()`)
- [x] Tester via DevTools → Application → IndexedDB → RemindMeDB

**Mini-exercice** :
> Dans la console du navigateur : `(await remindmeDB.categories.toArray())`
> Vérifie que les catégories par défaut sont bien présentes dans IndexedDB.

**Différence clé vs localStorage** :
```typescript
// localStorage (synchrone, bloquant)
const data = JSON.parse(localStorage.getItem('key'));

// Dexie (asynchrone, non-bloquant — toujours await ou .then())
const categories = await db.categories.toArray();
```

---

### Étape 8 — Services métier + NotificationService

**Concepts Angular abordés** : Injection de dépendances, `signal()`, `computed()`, `async/await`, Web Notifications API

#### Services métier

- [x] Créer `CategoryService` (loadAll, add, update, delete — toutes les méthodes sont `async`)
- [x] Créer `ActivityService` (loadAll, getByCategory, getUpcoming, getOverdue, markAsDone, add, update, delete)
- [x] Créer `ReminderService` (calcul `nextDueAt`, `daysUntilDue`, `isOverdue`)
- [x] Créer `UserService` (getUser, updateUser)
- [x] Exposer les données via des `Signal` Angular :
  ```typescript
  activities   = signal<Activity[]>([]);
  overdueCount = computed(() =>
    this.activities().filter(a => this.reminderService.daysUntilDue(a) < 0).length
  );
  ```

#### NotificationService (Phase 1 + 2)

- [x] Créer `NotificationService`
- [x] Implémenter `requestPermission()` (appelé une seule fois, au premier lancement)
- [x] Implémenter `notifyOverdue(activities)` — notification système au démarrage
- [x] Implémenter `getUrgentCount(activities)` — pour le badge visuel (indépendant de la permission)
- [x] Appeler `notifyOverdue()` depuis `AppComponent.ngOnInit()` après chargement des activités
- [x] Persister le statut de permission dans le profil User (`notificationsEnabled`)

**Flux complet au démarrage** :
```
AppComponent.ngOnInit()
  → StorageService.initializeDefaults()    (si premier lancement)
  → ActivityService.loadAll()              (charge le Signal)
  → NotificationService.notifyOverdue()   (notification système si permission OK)
  → ThemeService.applyStoredTheme()        (applique le thème persisté)
```

---

## PHASE 4 — Features principales

### Étape 9 — Dashboard (Écran A desktop + mobile)

**Concepts Angular abordés** : `@for`, `@if`, pipes, `ngClass`, `MatCard`, `MatChip`, binding sur Signal

**Ce que tu vas construire** :
- Bandeau de rappels urgents (pills colorées : en retard / aujourd'hui / cette semaine)
- Grille de cards par catégorie, chacune listant ses activités avec statut coloré
- Badge de statut sur chaque activité (✅ OK, 🔴 en retard, 🟡 bientôt)
- Bouton flottant FAB (+) pour ajouter une activité rapide

- [x] Implémenter `DashboardComponent` (injecter `ActivityService`, `CategoryService`, `NotificationService`)
- [x] Créer les pills de rappels urgents (computed depuis `overdueCount`, `upcomingToday`, etc.)
- [x] Créer les cards de catégorie avec leurs activités
- [x] Créer `ReminderBadgeComponent` réutilisable (affiche "dans 3j", "en retard", "✓ OK")
- [x] Implémenter l'action "Marquer comme fait" (bouton ✓ sur chaque activité)
- [x] Afficher le badge de compteur dans le `HeaderComponent` (`overdueCount` du service)
- [x] Adapter la vue mobile (une colonne au lieu de grille)

**Pipe utile à créer** :
```typescript
// Transforme une date en texte relatif : "dans 3 jours" / "hier" / "il y a 5 jours"
@Pipe({ name: 'relativeDate', standalone: true })
export class RelativeDatePipe implements PipeTransform {
  transform(isoDate: string, cycleInDays: number): string { ... }
}
```

---

### Étape 10 — Formulaires (Catégorie + Activité)

**Concepts Angular abordés** : Reactive Forms, `FormBuilder`, validateurs, `MatDialog`, `MatDatepicker`, `MAT_DATE_LOCALE`

**Formulaire Catégorie** (dans un `MatDialog`) :
- [x] Champ Nom (required, max 30 chars)
- [x] Sélecteur d'icône Material (grille d'icônes cliquables)
- [x] Sélecteur de couleur (palette prédéfinie, cases colorées cliquables)

**Formulaire Activité** (dans un `MatDialog`) :
- [x] Champ Titre (required)
- [x] Champ Description (optionnel, multiline `MatTextarea`)
- [x] Sélecteur de catégorie (`MatSelect`)
- [x] Date de dernière réalisation (`MatDatepicker`)
- [x] Cycle de répétition (`MatSelect` : 1j, 2j, 3j, 7j, 14j, 30j, 90j)
- [x] Validation et sauvegarde via `ActivityService.add()` / `ActivityService.update()`

**Point d'attention — dates en français** :
```typescript
// Dans app.config.ts (ou le composant qui utilise le datepicker)
providers: [
  { provide: MAT_DATE_LOCALE, useValue: 'fr-FR' },
  { provide: DateAdapter, useClass: MomentDateAdapter, deps: [MAT_DATE_LOCALE] }
]
// + npm install moment @angular/material-moment-adapter
```

---

### Étape 11 — Vue Calendrier (Écran B desktop)

**Concepts Angular abordés** : `MatCalendar`, `dateClass`, logique de dates, panneau latéral conditionnel

- [x] Afficher un `MatCalendar` full-width
- [x] Colorer les jours ayant des activités dues (classe CSS `calendar-day--due`)
- [x] Colorer différemment les jours avec activités en retard (`calendar-day--overdue`)
- [x] Panneau latéral droit : détail des activités du jour sélectionné
- [x] Bouton "Marquer comme fait" directement depuis le panneau latéral

**Logique de coloration des cases** :
```typescript
dateClass: MatCalendarCellClassFunction<Date> = (date) => {
  const overdue  = this.activityService.getOverdueForDate(date);
  const upcoming = this.activityService.getUpcomingForDate(date);
  if (overdue.length > 0)  return 'calendar-day--overdue';
  if (upcoming.length > 0) return 'calendar-day--due';
  return '';
};
```

---

### Étape 12 — Paramètres & Profil (Écran D desktop)

**Concepts Angular abordés** : two-way binding, `FileReader` API, toggle notifications

- [ ] Formulaire de profil : nom, avatar (upload image ou emoji sélectionnable)
- [ ] Toggle thème light/dark (lié à `ThemeService`)
- [ ] Toggle notifications on/off (lié à `NotificationService.requestPermission()`)
- [ ] Section "Mes catégories" : liste avec boutons éditer / supprimer
- [ ] Section "Données" : bouton export JSON, bouton import JSON, bouton remise à zéro
- [ ] Confirmation avant suppression ou reset (réutiliser `ConfirmDialogComponent`)

**Export de données** (via `StorageService.exportToJson()`) :
```typescript
async exportData(): Promise<void> {
  const json = await this.storageService.exportToJson();
  const blob = new Blob([json], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `remindme-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
```

---

## PHASE 5 — Qualité & Finitions

### Étape 13 — Animations & Micro-interactions

**Concepts Angular abordés** : `@angular/animations`, `trigger()`, `transition()`, `style()`

- [ ] Animation d'entrée des cards sur le dashboard (stagger : chaque card apparaît en décalé)
- [ ] Animation de validation "marquer comme fait" (coche + scale + fade)
- [ ] Transition de route (fade entre les pages)
- [ ] Animation d'ouverture des modales de formulaire

**Exemple de stagger sur les cards** :
```typescript
animations: [
  trigger('listStagger', [
    transition('* => *', [
      query(':enter', [
        style({ opacity: 0, transform: 'translateY(16px)' }),
        stagger(60, animate('300ms ease-out', style({ opacity: 1, transform: 'none' })))
      ], { optional: true })
    ])
  ])
]
```

---

### Étape 14 — PWA : configuration, notifications et test

**Concepts abordés** : Service Worker, `ngsw-config.json`, manifest, Notification Triggers API

- [ ] Configurer `ngsw-config.json` (mise en cache des assets, des routes et de Dexie)
- [ ] Personnaliser `manifest.webmanifest` (nom, description, couleur thème, icônes)
- [ ] Générer les icônes PWA 192×192 et 512×512 (outil : `pwa-asset-generator`)
- [ ] Générer une icône badge 72×72 (monochrome, pour les notifications Android)
- [ ] Tester `navigator.storage.persist()` confirmé dans DevTools → Application → Storage
- [ ] Builder en prod et tester : `ng build --configuration=production`
- [ ] Tester l'installation sur Android (Chrome → "Ajouter à l'écran d'accueil")
- [ ] Tester l'installation sur iOS (Safari → partager → "Sur l'écran d'accueil")
- [ ] Tester le mode offline : désactiver le réseau dans DevTools → Network → Offline
- [ ] Vérifier que les notifications s'affichent bien au redémarrage de la PWA installée

**Commande de build production** :
```powershell
ng build --configuration=production
# Fichiers générés dans dist/remindme/browser/
# Servir localement pour tester le SW : npx serve dist/remindme/browser
```

> **Note** : le Service Worker n'est actif qu'en production (`ng serve` le désactive volontairement).

---

### Étape 15 — ESLint, tests unitaires et accessibilité

**Concepts abordés** : Karma/Jasmine, `TestBed`, ESLint, attributs ARIA

- [ ] Corriger toutes les erreurs ESLint (`ng lint`)
- [ ] Écrire des tests unitaires pour les services critiques :
  - `ActivityService` : add, markAsDone, getOverdue
  - `ReminderService` : daysUntilDue (cas passé, présent, futur)
  - `StorageService` : export/import JSON round-trip
- [ ] Vérifier les contrastes couleur — outil : [Colour Contrast Checker](https://colourcontrast.cc/) (WCAG AA minimum)
- [ ] Ajouter les attributs `aria-label` sur tous les boutons sans texte visible
- [ ] Tester la navigation au clavier (Tab, Entrée, Échap sur les modales)

---

## Tableau de bord du projet

| # | Étape | Phase | Difficulté | Concepts Angular / Web clés |
|---|---|---|---|---|
| 1 | Environnement | Setup | ⭐ | — |
| 2 | Init projet | Setup | ⭐ | ng new, ng add, npm install dexie |
| 3 | Config projet | Setup | ⭐⭐ | ESLint, Prettier, tsconfig paths |
| 4 | GitHub | Setup | ⭐ | Git remote, branches |
| 5 | Thèmes light/dark | Layout | ⭐⭐ | Services, signal(), CSS variables |
| 6 | Layout & navigation | Layout | ⭐⭐⭐ | Router, Standalone, CDK Breakpoints |
| 7 | Modèles & Dexie DB | Core | ⭐⭐⭐ | Interfaces, IndexedDB, async/await |
| 8 | Services métier + Notifs | Core | ⭐⭐⭐ | signal(), computed(), Notifications API |
| 9 | Dashboard | Feature | ⭐⭐⭐ | @for, pipes, MatCard, Signal binding |
| 10 | Formulaires | Feature | ⭐⭐⭐⭐ | Reactive Forms, Dialog, Datepicker |
| 11 | Calendrier | Feature | ⭐⭐⭐ | MatCalendar, dateClass |
| 12 | Paramètres | Feature | ⭐⭐⭐ | Two-way binding, FileReader, Export |
| 13 | Animations | Finitions | ⭐⭐⭐ | @angular/animations, stagger |
| 14 | PWA complète | Finitions | ⭐⭐⭐ | ngsw, manifest, persist(), SW |
| 15 | Tests & Qualité | Finitions | ⭐⭐⭐⭐ | Jasmine, TestBed, ARIA |

---

## Conseils pour aborder chaque conversation

Quand tu démarres une nouvelle conversation sur une étape :

1. **Donne le contexte** : "Je travaille sur RemindMe (Angular 17+ / Material / Dexie.js / PWA), j'en suis à l'étape X"
2. **Montre où tu en es** : colle le code pertinent existant (service, composant, erreur console)
3. **Précise ta question** : "Je ne comprends pas pourquoi mon Signal ne se met pas à jour" plutôt que "ça marche pas"
4. **Demande des explications** : n'hésite pas à dire "explique-moi la différence entre `signal()` et `computed()`" — l'objectif c'est d'apprendre Angular, pas juste de copier du code

---

## Ressources de référence

| Ressource | URL | Usage |
|---|---|---|
| Angular Docs officielle | https://angular.dev | Référence principale |
| Angular Material | https://material.angular.io | Composants UI |
| Angular CDK | https://material.angular.io/cdk | BreakpointObserver, etc. |
| Dexie.js | https://dexie.org | Documentation IndexedDB wrapper |
| Web Notifications API | https://developer.mozilla.org/fr/docs/Web/API/Notifications_API | Référence notifications |
| Conventional Commits | https://www.conventionalcommits.org | Messages Git |
| Can I Use | https://caniuse.com | Compatibilité navigateurs (Notifications, IndexedDB) |
| Material Symbols | https://fonts.google.com/icons | Recherche d'icônes |
| pwa-asset-generator | https://github.com/elegantapp/pwa-asset-generator | Génération icônes PWA |
