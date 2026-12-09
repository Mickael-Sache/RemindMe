# Étape 12 — Paramètres & Profil

> Plan rédigé par `angular-planner`. Questions ouvertes **tranchées par l'humain** (cf. § 12).
> Base : Angular 22.0, Material 22.0 (M3), Dexie 4.4, app zoneless, OnPush par défaut,
> pas de `@angular/animations`. Branche : `features/etape-12-parametres` (déjà créée).

---

## 1. Objectif

Remplacer la page placeholder `/settings` par une vraie page Paramètres : profil (nom + avatar
emoji ou image, affiché aussi dans le header), préférences (thème persistant dans le profil,
notifications), gestion des catégories (éditer / supprimer avec cascade sur les activités) et
gestion des données (export, import validé, remise à zéro), toutes les actions destructives passant
par un `ConfirmDialog` enfin implémenté. L'édition de catégorie est retirée de la card du dashboard.

---

## 2. Découpage en sous-étapes (validé)

| Sous-étape                               | Contenu                                                                                                                                                             | Fichiers (hors specs) |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| **12a — Fondations core**                | `ConfirmDialog`, validation d'import, `clearAll` / `resetToDefaults`, `UserService`, `NotificationService`, `CategoryService` (comptage + cascade), `AvatarService` | ~10                   |
| **12b — Profil, préférences, header**    | Page Settings (squelette), section Profil, section Préférences (thème + notifications), persistance du thème dans le profil, avatar dans le header                  | ~14                   |
| **12c — Catégories, données, dashboard** | Section Catégories, section Données, retrait du bouton d'édition de catégorie du dashboard                                                                          | ~11                   |

Chaque sous-étape fait un cycle implementer → test-writer → reviewer et passe la définition de
« terminé ». 12b dépasse légèrement le seuil de 10 fichiers à cause du header, mais chaque fichier
y est peu modifié ; pas de nouvelle découpe.

---

## 3. État des lieux (code existant)

| Élément                                 | Constat                                                                                                        | Conséquence                                                                    |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `features/settings/settings.ts`         | Placeholder avec template inline ; `settings.html` / `.scss` existent mais inutilisés (`templateUrl` commenté) | Basculer sur `templateUrl` / `styleUrl`                                        |
| `shared/components/confirm-dialog/*`    | Coquille vide (`<p>confirm-dialog works!</p>`)                                                                 | À implémenter (§ 7.4)                                                          |
| `StorageService.importFromJson`         | `JSON.parse` brut, aucun contrôle, `bulkAdd(data.x)` sur `any` implicite                                       | Validation complète avant écriture (§ 7.3)                                     |
| `StorageService.clearAll`               | Vide `categories` + `activities`, **pas `users`**, hors transaction                                            | Corriger (§ 7.5)                                                               |
| `StorageService.exportToJson`           | `{ categories, activities, users }` sans métadonnées                                                           | Enveloppe versionnée ; l'ancien format reste accepté à l'import                |
| `UserService.currentUser`               | `signal` public mutable, jamais lu, `getUser()` jamais appelé ; id `1` codé en dur                             | `.asReadonly()`, id réel mémorisé, chargement au démarrage (`App`)             |
| `NotificationService.requestPermission` | Correct, mais aucun accès à l'état courant de permission                                                       | Ajouter `permissionState()` / `isSupported()`                                  |
| `ThemeService`                          | Source = `localStorage` ; `User.theme` jamais synchronisé ; le header appelle `toggleTheme()`                  | `ThemeService` persiste aussi dans `User.theme` via `UserService` (décision 1) |
| `CategoryService.delete`                | Supprime sans tenir compte des activités → orphelines                                                          | Cascade transactionnelle (décision 3, § 7.6)                                   |
| `ActivityGrid` (dashboard)              | Bouton icône `edit` (sans `aria-label`) → `editCategory` → `Dashboard.openEditCategory`                        | À retirer (12c) ; FAB d'ajout de catégorie conservé (décision 9)               |
| `CategoryDialog`                        | Réutilisable tel quel depuis Settings                                                                          | Erreurs Dexie / `aria-label` : **hors périmètre**, étape 16 (décision 7)       |
| `Header`                                | Icône `account_circle` fixe ; bouton thème sans `aria-label`                                                   | Afficher l'avatar du profil (décision 8)                                       |
| `Activity.lastDoneAt`                   | Deux formats coexistent : `YYYY-MM-DD` (`markAsDone`) et ISO complet (`ActivityDialog`)                        | Le validateur accepte les deux                                                 |
| Schéma Dexie                            | `version(1)`, `users: '++id'`, `activities` indexé sur `categoryId`                                            | **Pas de changement de schéma** (§ 7.8)                                        |

---

## 4. Fichiers

### 12a — Fondations core

**À créer**

- `src/app/core/models/backup.model.ts` — types de l'export.
- `src/app/core/services/backup-validator.ts` — fonctions pures de validation (pas d'`@Injectable`, pas de Dexie).
- `src/app/core/services/backup-validator.spec.ts`
- `src/app/core/services/avatar.service.ts`
- `src/app/core/services/avatar.service.spec.ts`

**À modifier**

- `src/app/core/services/storage.service.ts` (+ `.spec.ts`)
- `src/app/core/services/user.service.ts` (+ `.spec.ts`)
- `src/app/core/services/notification.service.ts` (+ `.spec.ts`)
- `src/app/core/services/category.service.ts` (+ `.spec.ts`) — comptage + suppression en cascade
- `src/app/shared/components/confirm-dialog/confirm-dialog.ts` / `.html` / `.scss` / `.spec.ts`

### 12b — Profil, préférences, header

**À créer**

- `src/app/features/settings/components/profile-section/profile-section.ts` / `.html` / `.scss` / `.spec.ts`
- `src/app/features/settings/components/preferences-section/preferences-section.ts` / `.html` / `.scss` / `.spec.ts`

**À modifier**

- `src/app/features/settings/settings.ts` / `.html` / `.scss` / `.spec.ts`
- `src/app/core/services/theme.service.ts` (+ `.spec.ts`) — persistance dans le profil
- `src/app/layout/header/header.ts` / `.html` / `.scss` (+ `.spec.ts`) — avatar + toggle thème avec gestion d'erreur
- `src/app/app.ts` (+ `app.spec.ts` si besoin) — `userService.getUser()` après `initializeDefaults()`

### 12c — Catégories, données, dashboard

**À créer**

- `src/app/features/settings/components/categories-section/categories-section.ts` / `.html` / `.scss` / `.spec.ts`
- `src/app/features/settings/components/data-section/data-section.ts` / `.html` / `.scss` / `.spec.ts`

**À modifier**

- `src/app/features/settings/settings.html` (intégration des 2 sections)
- `src/app/features/settings/settings.ts` / `.spec.ts` : `ngOnInit` avec chargements
  `CategoryService.loadAll()` + `ActivityService.loadAll()` en try/catch → snackbar d'échec (§ 5.10).
  **Reporté de 12b en 12c** (décision post-revue 12b : seules les sections 12c en ont besoin) ;
  retirer alors le commentaire de `settings.spec.ts` qui signale ce report.
- `src/app/features/dashboard/components/activity-grid/activity-grid.ts` / `.html` / `.scss`
- `src/app/features/dashboard/dashboard.ts` / `.html`

Aucune nouvelle dépendance npm (MatSlideToggle, MatList, MatDialog, MatSnackBar déjà fournis par
`@angular/material` ; redimensionnement via `<canvas>` natif ; pas de bibliothèque d'emoji-picker).

---

## 5. Signatures

### 5.1 `core/models/backup.model.ts`

```ts
export const BACKUP_FORMAT = 'remindme-backup';
export const BACKUP_VERSION = 1;

export interface BackupData {
  categories: Category[];
  activities: Activity[];
  users: User[]; // 0 ou 1 élément après validation
}

export interface BackupEnvelope extends BackupData {
  format: typeof BACKUP_FORMAT;
  version: number; // version du format d'export (indépendante de la version Dexie)
  exportedAt: string; // ISO 8601
}

export type BackupValidationResult =
  | { ok: true; data: BackupData }
  | { ok: false; errors: string[] }; // messages FR, affichables

export interface ImportResult {
  defaultProfileCreated: boolean; // true si le fichier ne contenait aucun profil
}
```

### 5.2 `core/services/backup-validator.ts` (fonctions pures)

```ts
export const MAX_IMPORT_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo
export const MAX_AVATAR_DATA_URL_LENGTH = 200_000; // ~150 Ko binaires

export function parseBackup(json: string): BackupValidationResult;
// exportées pour les tests :
export function validateBackup(raw: unknown): BackupValidationResult;
export function isCategory(value: unknown): value is Category;
export function isActivity(value: unknown): value is Activity;
export function isUser(value: unknown): value is User;
export function isValidAvatar(value: string): boolean;
```

### 5.3 `StorageService`

```ts
export const DEFAULT_USER: Omit<User, 'id'> =
  { name: 'Utilisateur', avatar: '😊', theme: 'dark', notificationsEnabled: false };

async exportToJson(): Promise<string>;                   // enveloppe BackupEnvelope
async importFromJson(json: string): Promise<ImportResult>;
// throw BackupValidationError si invalide → AUCUNE écriture
// users vide → profil DEFAULT_USER ajouté dans la même transaction, defaultProfileCreated = true
async clearAll(): Promise<void>;                         // vide categories + activities + users (transaction)
async resetToDefaults(): Promise<void>;                  // clearAll → themeService.clearStoredTheme() → initializeDefaults → reloadAll
private async reloadAll(): Promise<void>;                // recharge signaux Category / Activity / User + themeService.applyTheme(user.theme)

export class BackupValidationError extends Error { constructor(readonly errors: string[]) }
```

`initializeDefaults()` réutilise `DEFAULT_USER` (pas de duplication). `StorageService` injecte
`CategoryService`, `ActivityService`, `UserService`, `ThemeService` pour recharger les signaux
**après** l'écriture en base. Pas de dépendance circulaire (aucun n'injecte `StorageService` ;
`ThemeService` → `UserService` seulement).

### 5.4 `UserService` (seul service passé en `asReadonly` à cette étape — décision 6)

```ts
private readonly _currentUser = signal<User | null>(null);
readonly currentUser = this._currentUser.asReadonly();
private userId: number | null = null;

async getUser(): Promise<void>;   // remindmeDB.users.toCollection().first() → mémorise l'id réel
async updateUser(changes: Partial<Omit<User, 'id'>>): Promise<void>;
// si userId inconnu → getUser() d'abord ; si toujours aucun profil → no-op
async updateProfile(name: string, avatar: string): Promise<void>;   // trim + validation, puis updateUser
```

> L'id `1` codé en dur est supprimé : après reset ou import, l'auto-incrément Dexie ne garantit
> pas l'id 1.

### 5.5 `ThemeService` (décisions 1 et 4)

```ts
private readonly userService = inject(UserService);

applyStoredTheme(): void;                       // inchangé (localStorage puis préférence système)
applyTheme(theme: Theme): void;                 // classe body + signal + localStorage, SANS écriture profil
async setTheme(theme: Theme): Promise<void>;    // applyTheme(theme) puis await userService.updateUser({ theme })
async toggleTheme(): Promise<void>;             // setTheme(inverse du thème courant)
clearStoredTheme(): void;                       // localStorage.removeItem('remindme-theme')
```

- L'application visuelle est **synchrone** (pas de latence perçue) ; la persistance profil est
  `await`ée et l'erreur est propagée à l'appelant, qui l'affiche via `MatSnackBar`
  (`PreferencesSection`, `Header`). Le service n'affiche rien lui-même.
- `applyTheme` (sans écriture) est utilisé par `reloadAll` après import / reset pour éviter une
  écriture redondante en base.

### 5.6 `NotificationService`

```ts
isSupported(): boolean;                                       // 'Notification' in window
permissionState(): NotificationPermission | 'unsupported';    // lecture passive, ne déclenche rien
async requestPermission(): Promise<boolean>;                  // inchangé
```

### 5.7 `CategoryService` (décision 3)

```ts
private readonly activityService = inject(ActivityService);

async countActivities(id: number): Promise<number>;
// remindmeDB.activities.where('categoryId').equals(id).count()

async deleteWithActivities(id: number): Promise<number>;
// transaction 'rw' (categories, activities) :
//   n = activities.where('categoryId').equals(id).delete(); categories.delete(id)
// après commit : this.categories.update(filtre) puis await activityService.loadAll()
// retourne n (nombre d'activités supprimées)
```

`delete(id)` existant est conservé (utilisable pour une catégorie vide) ; la section Catégories
appelle toujours `deleteWithActivities` (comportement identique si `n === 0`).
Pas de dépendance circulaire : `ActivityService` n'injecte que `ReminderService`.

### 5.8 `AvatarService`

```ts
export const AVATAR_ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const AVATAR_MAX_INPUT_BYTES = 2 * 1024 * 1024;   // 2 Mo avant redimensionnement
export const AVATAR_SIZE_PX = 128;

async fromFile(file: File): Promise<string>;   // data URL image/webp (fallback image/jpeg), 128×128, recadrage centré
isImageAvatar(avatar: string): boolean;        // avatar.startsWith('data:image/')
```

Lève une `Error` avec message FR si type non accepté, fichier trop lourd ou décodage impossible.

### 5.9 `ConfirmDialog` (`shared/components/confirm-dialog/confirm-dialog.ts`)

```ts
export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmLabel?: string; // défaut 'Confirmer'
  cancelLabel?: string; // défaut 'Annuler'
  destructive?: boolean; // bouton de confirmation en couleur « error »
}

export class ConfirmDialog {
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject<MatDialogRef<ConfirmDialog, boolean>>(MatDialogRef);
  confirm(): void; // close(true)
  cancel(): void; // close(false)
}

/** Ouvre le dialog et résout toujours un booléen (Échap / clic backdrop → false). */
export function openConfirmDialog(dialog: MatDialog, data: ConfirmDialogData): Promise<boolean>;
```

### 5.10 Composants (standalone, `inject()`, signal `input()` / `output()`)

| Composant            | Inputs / Outputs                      | Services injectés                                                                                         |
| -------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Settings` (page)    | —                                     | `CategoryService`, `ActivityService`, `UserService`, `MatSnackBar` (chargements en `ngOnInit`, try/catch) |
| `ProfileSection`     | aucun (lit `UserService.currentUser`) | `UserService`, `AvatarService`, `MatSnackBar`                                                             |
| `PreferencesSection` | aucun                                 | `ThemeService`, `NotificationService`, `UserService`, `MatSnackBar`                                       |
| `CategoriesSection`  | aucun                                 | `CategoryService`, `ActivityService`, `MatDialog`, `MatSnackBar`                                          |
| `DataSection`        | aucun                                 | `StorageService`, `MatDialog`, `MatSnackBar`                                                              |
| `Header` (modifié)   | inchangé                              | + `UserService`, `AvatarService`, `MatSnackBar`                                                           |

`Header` ajoute :

```ts
readonly user = this.userService.currentUser;
readonly avatarKind = computed<'image' | 'emoji' | 'none'>(...);
readonly profileLabel = computed(() => user() ? `Profil et paramètres de ${user()!.name}` : 'Profil et paramètres');
async onToggleTheme(): Promise<void>;   // await themeService.toggleTheme(), catch → snackbar
```

Formulaire profil (Reactive Forms typé) :

```ts
form = inject(FormBuilder).nonNullable.group({
  name: ['', [Validators.required, Validators.maxLength(30), noWhitespaceValidator]],
  avatar: ['', [Validators.required]], // emoji ou data URL
});
```

`patchValue` depuis `currentUser()` via `effect()` tant que le formulaire est `pristine`.

---

## 6. Sous-tâches ordonnées

### 12a — Fondations core

1. **`ConfirmDialog`** : implémentation + `openConfirmDialog` + spec.
2. **`backup.model.ts` + `backup-validator.ts`** : fonctions pures + spec exhaustive (sans Dexie).
3. **`UserService`** : `asReadonly`, id réel, `updateUser` robuste, `updateProfile`. Spec.
4. **`StorageService`** : `DEFAULT_USER`, export enveloppé, import validé (profil par défaut si
   `users` vide), `clearAll` corrigé, `resetToDefaults`, `reloadAll`. Spec fake-indexeddb.
   _(Dépend de `ThemeService.applyTheme` / `clearStoredTheme` : ajouter ces deux méthodes
   synchrones dès 12a, sans toucher à `setTheme` / `toggleTheme` qui relèvent de 12b.)_
5. **`NotificationService`** : `isSupported`, `permissionState`. Spec (mock `window.Notification`).
6. **`CategoryService`** : `countActivities`, `deleteWithActivities`. Spec.
7. **`AvatarService`** : redimensionnement canvas. Spec avec canvas / `createImageBitmap` mockés.

> Ajustement liste fichiers 12a : `src/app/core/services/theme.service.ts` (+ spec) est touché dès 12a
> pour `applyTheme` / `clearStoredTheme` (ajouts purs, sans changement de comportement).

### 12b — Profil, préférences, header

8. **`App`** : `await userService.getUser()` après `initializeDefaults()` (le profil est chargé
   avant tout affichage du header, pas de course au premier lancement).
9. **`ThemeService`** : `setTheme` / `toggleTheme` async avec persistance profil. Spec.
10. **Page `Settings`** : `templateUrl`, layout en `mat-card` par section, `<h1>` « Paramètres ».
11. **`ProfileSection`** : nom, avatar (grille d'emojis + saisie libre d'un emoji + « Importer une
    image » via `<input type="file" hidden>`), aperçu, « Retirer l'image » (retour à l'emoji par
    défaut), « Enregistrer ».
12. **`PreferencesSection`** : toggle « Thème sombre » (→ `setTheme`, erreur → snackbar) ; toggle
    notifications (§ 7.1).
13. **`Header`** : avatar (§ 7.9) + `onToggleTheme()` avec snackbar d'erreur + `aria-label`
    sur le bouton thème (« Passer en thème sombre / clair »).

### 12c — Catégories, données, dashboard

16bis. **Indicateur de chargement `DataSection`** (ajout post-implémentation 12c, validé par l'humain) :
`mat-progress-bar` indéterminée + texte « Import en cours… » / « Réinitialisation en cours… »
pendant import et reset, affichée seulement après ~300 ms ; `aria-live="polite"` sur le texte,
`aria-busy` sur la section. Le bref passage du header à `account_circle` pendant le reset est
accepté (fondu prévu à l'étape 13).
13bis. **`Settings`** (reporté de 12b) : `ngOnInit` → chargements catégories + activités, try/catch →
snackbar ; tests « chargements appelés » et « snackbar si échec ». 14. **`CategoriesSection`** : liste (`mat-list`) avec `CategoryBadge`, nom, nombre d'activités
(`activityService.getByCategory(id).length` via `computed`), boutons icône éditer / supprimer
(`aria-label="Modifier la catégorie {{ nom }}"`, `"Supprimer la catégorie {{ nom }}"`),
bouton « Nouvelle catégorie ». Édition / création via `CategoryDialog` existant.
Suppression : `countActivities` → `ConfirmDialog` adapté (§ 7.6) → `deleteWithActivities` →
snackbar « Catégorie supprimée » / « Catégorie et N activité(s) supprimées ». 15. **`DataSection`** : Exporter (`remindme-backup-AAAA-MM-JJ.json` via `Blob` +
`URL.createObjectURL` + revoke) ; Importer (`accept="application/json,.json"`, contrôle de taille,
`ConfirmDialog`, `importFromJson`, snackbar de succès, snackbar supplémentaire si
`defaultProfileCreated`) ; Réinitialiser (`ConfirmDialog` destructif, `resetToDefaults`,
try/catch → snackbar d'erreur explicite, car `resetToDefaults` n'est pas atomique et un échec
de `initializeDefaults` peut laisser la base vide — décision post-revue 12a). 16. **Dashboard** : retirer le bouton `edit` de `ActivityGrid` (template, output `editCategory`,
styles `.edit-category-btn`), retirer `(editCategory)` et `openEditCategory` de `Dashboard`.
**Le FAB d'ajout de catégorie est conservé** (`openAddCategory`, import `CategoryDialog` maintenu).

---

## 7. Points d'attention obligatoires

### 7.1 Notifications : permission uniquement sur clic

- `requestPermission()` n'est appelé **que** dans le handler `(change)` du toggle, jamais dans
  un constructeur, `ngOnInit`, `effect()` ou au chargement de l'app.
- État affiché = `computed(() => user()?.notificationsEnabled === true && permission() === 'granted')`,
  `permission` étant un `signal` initialisé par `permissionState()` (lecture passive).
- Flux à l'activation :
  1. `!isSupported()` → snackbar « Les notifications ne sont pas prises en charge par ce navigateur. », toggle à off.
  2. `permissionState() === 'denied'` → **pas** d'appel à `requestPermission` ; snackbar
     « Notifications bloquées : autorisez-les dans les paramètres du navigateur. », toggle à off.
  3. Sinon `await requestPermission()` : `true` → `updateUser({ notificationsEnabled: true })` + snackbar de succès ;
     `false` → toggle à off + snackbar « Notifications refusées. ».
- Désactivation : `updateUser({ notificationsEnabled: false })` (la permission navigateur ne peut pas être révoquée par JS).
- **Piège `mat-slide-toggle`** : l'état interne bascule avant le handler async. En cas de refus,
  remettre explicitement `event.source.checked = false`. Toggle `[disabled]` pendant la demande.
- Hors périmètre : `notifyOverdue` n'est appelé nulle part aujourd'hui (étape 15).

### 7.2 Reset et suppressions via `ConfirmDialog`

| Action                               | Titre                                         | Message                                                                                                       | Bouton             | `destructive` |
| ------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------ | ------------- |
| Supprimer une catégorie **vide**     | « Supprimer la catégorie ? »                  | « La catégorie « {nom} » sera supprimée. »                                                                    | « Supprimer »      | oui           |
| Supprimer une catégorie **utilisée** | « Supprimer la catégorie et ses activités ? » | « La catégorie « {nom} » contient N activité(s). Elles seront définitivement supprimées avec la catégorie. »  | « Tout supprimer » | oui           |
| Importer un fichier                  | « Remplacer toutes les données ? »            | Données actuelles écrasées, conseil d'export préalable                                                        | « Importer »       | oui           |
| Réinitialiser                        | « Tout réinitialiser ? »                      | Activités, catégories, profil et thème réinitialisés ; catégories et profil par défaut recréés ; irréversible | « Réinitialiser »  | oui           |

Échap / clic hors dialog / « Annuler » → `false` → aucune écriture.

### 7.3 Validation de `StorageService.importFromJson`

Ordre strict : **lire → parser → valider tout → seulement ensuite transaction d'écriture.**

1. `DataSection` refuse un fichier > `MAX_IMPORT_SIZE_BYTES` avant lecture.
2. `parseBackup(json)` : `JSON.parse` en try/catch → « Fichier JSON illisible ».
3. Racine : objet non-null. Formats acceptés :
   - **v1 enveloppé** (`format === 'remindme-backup'`, `version` entier ≤ `BACKUP_VERSION`) ;
   - **legacy** (export actuel sans `format`) : `{ categories, activities, users }`.
   - `version > BACKUP_VERSION` → « Sauvegarde créée par une version plus récente de RemindMe ».
4. `categories`, `activities`, `users` : tableaux obligatoires.
5. Par élément (type guards, liste blanche de champs, index fautif dans le message) :
   - **Category** : `id` entier > 0 ; `name` string non vide ≤ 30 ; `icon` string non vide ;
     `color` string non vide ; `order` absent ou nombre fini.
   - **Activity** : `id` entier > 0 ; `categoryId` entier > 0 ; `title` string non vide ;
     `description` absent ou string ; `lastDoneAt` string parsable (`YYYY-MM-DD` ou ISO complet) ;
     `lastMarkedDoneAt` absent ou idem ; `cycleInDays` entier ≥ 1.
   - **User** : `id` entier > 0 ; `name` string non vide ; `avatar` = emoji (1 graphème via
     `Intl.Segmenter`) **ou** data URL `data:image/(png|jpeg|webp);base64,…` ≤ `MAX_AVATAR_DATA_URL_LENGTH` ;
     `theme` ∈ `'light' | 'dark'` ; `notificationsEnabled` booléen.
6. Cohérence globale :
   - ids uniques par table ;
   - chaque `activity.categoryId` référence une catégorie du fichier ;
   - **`users.length > 1` → refus « Fichier invalide : plusieurs profils trouvés »** (décision 5) ;
   - **`users.length === 0` → accepté** (décision 5).
7. Objets **neufs** ne contenant que les champs connus (champs inconnus ignorés).
8. `ok: false` → `throw new BackupValidationError(errors)` **sans aucun appel Dexie**.
9. `ok: true` → transaction `rw` sur les 3 tables : `clear()` ×3, `bulkAdd` ×3 (ids conservés),
   puis si `users` était vide : `users.add(DEFAULT_USER)` **dans la même transaction**.
   Rollback automatique Dexie en cas d'échec.
10. Après commit : `reloadAll()` (signaux + `themeService.applyTheme(user.theme)`), retour
    `{ defaultProfileCreated }`.
11. UI : si `defaultProfileCreated` → snackbar « Aucun profil dans le fichier : un profil par défaut a été créé. »

**Round-trip sans perte** : export → import → export produit des `categories` / `activities` /
`users` strictement égaux (`toEqual`), avatar image et ids compris.

Erreurs UI : `BackupValidationError` → snackbar « Import impossible : {premier message} (+N autres) » ;
autre erreur → « Erreur lors de l'import, aucune donnée n'a été modifiée. »

### 7.4 Implémentation de `ConfirmDialog`

- Données typées `ConfirmDialogData` via `inject<ConfirmDialogData>(MAT_DIALOG_DATA)`, résultat
  `MatDialogRef<ConfirmDialog, boolean>`.
- Template : `<h2 mat-dialog-title>` (fournit `aria-labelledby`), `<mat-dialog-content id="confirm-dialog-message">`,
  `<mat-dialog-actions align="end">` : « Annuler » (`matButton`, `cdkFocusInitial` → focus initial sur
  l'action **non destructive**) et « Confirmer » (`matButton="filled"`, classe `confirm--destructive`
  si `destructive` → tokens `--mat-sys-error` / `--mat-sys-on-error`, contraste AA en light et dark).
- Config dans `openConfirmDialog` : `role: 'alertdialog'`, `width: '400px'`, `maxWidth: '90vw'`,
  `ariaDescribedBy: 'confirm-dialog-message'`, `disableClose: false` (Échap / backdrop → `undefined` → `false`).
- Aucune logique métier dans le dialog.

### 7.5 `StorageService.clearAll()` vide aussi `users`

```ts
await remindmeDB.transaction(
  'rw',
  remindmeDB.categories,
  remindmeDB.activities,
  remindmeDB.users,
  async () => {
    await categories.clear();
    await activities.clear();
    await users.clear();
  }
);
```

- Tout ou rien (aujourd'hui `Promise.all` hors transaction → état partiel possible).
- `clearAll()` = primitive « base vide ». L'action UI « Réinitialiser » appelle `resetToDefaults()` :
  1. `clearAll()` ;
  2. `themeService.clearStoredTheme()` — **efface `remindme-theme` du localStorage** (décision 4) ;
  3. `initializeDefaults()` — catégories par défaut + profil `DEFAULT_USER` (thème `dark`) ;
  4. `reloadAll()` — recharge les signaux et **applique le thème du profil par défaut** via `applyTheme`
     (qui réécrit `remindme-theme` = `dark`, cohérent avec le profil).

### 7.6 Suppression d'une catégorie encore utilisée (décision 3 : cascade)

- Pas de blocage. Flux `CategoriesSection.onDelete(category)` :
  1. `n = await categoryService.countActivities(id)` (try/catch → snackbar) ;
  2. `n === 0` → `ConfirmDialog` simple ; `n > 0` → `ConfirmDialog` indiquant les N activités qui
     seront supprimées (§ 7.2) ;
  3. si confirmé → `await categoryService.deleteWithActivities(id)` : **une seule transaction Dexie**
     sur `categories` + `activities` ; après commit, mise à jour du signal `categories` puis
     `activityService.loadAll()` ;
  4. snackbar de succès ; erreur → snackbar, base intacte (rollback).
- Aucun accès Dexie depuis le composant. Aucune activité orpheline possible.
- Impact dashboard : les sets `hiddenCategoryIds` / `shownEmptyCategoryIds` du dashboard peuvent
  contenir un id supprimé : sans effet (filtrage sur `categories()`), pas de correction nécessaire.

### 7.7 Avatar image : stockage, format, impact export

- Stocké dans `User.avatar: string` (emoji **ou** data URL), discriminé par le préfixe `data:image/`.
  Pas de Blob en base (non sérialisable en JSON).
- Entrée : PNG / JPEG / WebP, ≤ 2 Mo. **SVG refusé**.
- Traitement : `createImageBitmap(file)` → recadrage carré centré → canvas 128×128 →
  `toDataURL('image/webp', 0.85)` (fallback `image/jpeg` si le navigateur renvoie du PNG).
  Taille attendue 10–40 Ko ; contrôle final ≤ `MAX_AVATAR_DATA_URL_LENGTH`.
- Affichage `<img [src]>` : le sanitizer Angular accepte `data:image/(png|jpeg|webp)` → **pas** de
  `bypassSecurityTrust*`.
- Export : l'avatar part tel quel dans `users[0].avatar` ; l'import re-valide format et taille.
- Emoji : grille de ~16 emojis + champ libre validé « 1 graphème » (`Intl.Segmenter('fr', { granularity: 'grapheme' })`).
  Boutons emoji : `aria-label="Choisir l'avatar {{ emoji }}"`, `aria-pressed`.

### 7.8 Schéma Dexie

- **Aucune nouvelle version** : `avatar` existe déjà, `categoryId` est déjà indexé (comptage et
  suppression en cascade via `where('categoryId')`), aucun nouvel index.
- `version(1)` **n'est pas modifiée**. Un éventuel besoin futur passerait par `this.version(2)`
  (+ `.upgrade()`), `BACKUP_VERSION` restant indépendant de la version Dexie.

### 7.9 Avatar dans le header (décision 8, sous-étape 12b)

- Fichiers : `src/app/layout/header/header.ts` / `.html` / `.scss` (+ `.spec.ts`), `src/app/app.ts`
  (chargement du profil au démarrage).
- Le bouton profil (`routerLink="/settings"`) affiche selon `avatarKind()` :
  - `'image'` → `<img class="avatar-img" [src]="user()!.avatar" alt="">` (32×32, `border-radius: 50%`,
    `object-fit: cover`) — `alt` vide car le bouton porte déjà le libellé (évite la double annonce) ;
  - `'emoji'` → `<span class="avatar-emoji" aria-hidden="true">{{ user()!.avatar }}</span>` ;
  - `'none'` (profil non chargé / absent) → **fallback** `<mat-icon>account_circle</mat-icon>`.
- `[attr.aria-label]="profileLabel()"` (« Profil et paramètres de {nom} » / « Profil et paramètres »),
  `matTooltip` conservé.
- Mise à jour instantanée après enregistrement du profil, import ou reset (signal `currentUser` partagé).
- Bouton thème du header : `aria-label` ajouté, `(click)="onToggleTheme()"` (persistance profil + snackbar d'erreur).

---

## 8. Accessibilité

- `aria-label` sur tous les boutons icône ajoutés (éditer / supprimer catégorie, choix d'emoji,
  retrait d'image, bouton thème du header, bouton profil du header).
- « Importer une image » / « Importer » = vrais `<button>` qui déclenchent `fileInput.click()` ;
  les `<input type="file">` cachés ont un `aria-label`.
- Toggles `mat-slide-toggle` avec libellé visible.
- Sections : `<section aria-labelledby>` + `<h2>` ; un seul `<h1>` « Paramètres ».
- Erreurs de formulaire via `mat-error` ; messages via `MatSnackBar` (live announcer Material).
- Le retrait du bouton `edit` du dashboard supprime un bouton icône sans `aria-label`.
- Hors périmètre (étape 16) : `aria-label` des boutons d'icônes / couleurs de `CategoryDialog`.

---

## 9. Tests attendus

### 12a

- **ConfirmDialog** : rend titre / message / libellés par défaut et personnalisés ; `confirm()` → `close(true)` ;
  `cancel()` → `close(false)` ; classe destructive ; `openConfirmDialog` résout `false` si
  `afterClosed` émet `undefined` (Échap) ; focus initial sur Annuler.
- **backup-validator** : legacy valide ; v1 valide ; JSON illisible ; racine non objet / `null` / tableau ;
  tableau manquant ; chaque champ obligatoire manquant ou mal typé ; `cycleInDays` 0 / négatif / décimal ;
  `lastDoneAt` non parsable ; `categoryId` orphelin ; ids dupliqués ; avatar multi-graphème, SVG, trop
  long refusés ; `version` future refusée ; champs inconnus supprimés ;
  **`users: []` accepté** ; **2 profils → erreur « Fichier invalide : plusieurs profils trouvés »**.
- **StorageService** (base supprimée / recréée entre chaque test) :
  round-trip export → import → export identique (avec avatar data URL) ; import invalide → base
  **inchangée** (comptes avant / après) ; import legacy OK ; **import `users: []` → 1 profil
  `DEFAULT_USER` en base, `defaultProfileCreated === true`** ; import avec 1 profil →
  `defaultProfileCreated === false` ; `clearAll` vide les 3 tables ;
  **`resetToDefaults` → 7 catégories, 0 activité, 1 profil par défaut, `remindme-theme` supprimé
  puis valant `dark`, classe `theme-dark` sur `body`, signaux rechargés** ;
  export contient `format`, `version`, `exportedAt`.
- **UserService** : pas de `.set` exposé sur `currentUser` ; `getUser` trouve le profil même si
  son id ≠ 1 ; `updateUser` sans profil chargé → charge puis met à jour ; `updateProfile` trim le nom,
  base **puis** signal.
- **NotificationService** : `isSupported` false sans `Notification` ; `permissionState` sans appel à
  `requestPermission` (spy).
- **CategoryService** : `countActivities` (0, N) ; **`deleteWithActivities`** : supprime la catégorie
  et uniquement ses activités (celles des autres catégories intactes), retourne N, met à jour le signal
  `categories` et le signal `activities` ; catégorie vide → retourne 0 ; **échec simulé dans la
  transaction → ni catégorie ni activité supprimée** (atomicité).
- **ThemeService** (ajouts 12a) : `applyTheme` n'écrit pas en base ; `clearStoredTheme` supprime la clé.
- **AvatarService** : type refusé, > 2 Mo refusé, succès → `data:image/…` (canvas mocké), décodage en échec → message FR.

### 12b

- **App** : `getUser()` appelé après `initializeDefaults()`.
- **ThemeService** : `setTheme` applique la classe, écrit `localStorage` **et** `User.theme` en base ;
  `toggleTheme` inverse et persiste ; erreur Dexie propagée (thème visuel quand même appliqué).
- **Settings** : crée la page, appelle les chargements, snackbar si échec.
- **ProfileSection** : pré-remplissage ; nom vide / espaces / > 30 → invalide ; sélection d'emoji ;
  upload valide → aperçu ; upload invalide → snackbar, avatar inchangé ; enregistrer → `updateProfile` ;
  erreur Dexie → snackbar.
- **PreferencesSection** : toggle thème → `setTheme`, erreur → snackbar ; notifications : **aucun appel
  à `requestPermission` à l'init** (spy) ; clic + `granted` → on + persistance ; clic + refus → off +
  snackbar ; `denied` préalable → pas d'appel, off + snackbar ; non supporté → off + snackbar ;
  désactivation → `notificationsEnabled: false`.
- **Header** : avatar emoji affiché ; avatar image → `<img>` ; pas de profil → `account_circle` ;
  `aria-label` contenant le nom ; mise à jour après changement du signal ; bouton thème → `toggleTheme`,
  erreur → snackbar.

### 12c

- **CategoriesSection** : liste avec compteurs ; éditer ouvre `CategoryDialog` avec la catégorie ;
  « Nouvelle catégorie » ouvre `CategoryDialog` vide ; catégorie vide + confirm `true` →
  `deleteWithActivities` ; **catégorie avec N activités → message du `ConfirmDialog` contient N** ;
  confirm `false` → aucune suppression ; confirm `true` → `deleteWithActivities` + snackbar mentionnant N ;
  erreur → snackbar.
- **DataSection** : export → téléchargement (spy `URL.createObjectURL`) ; fichier trop gros refusé sans
  lecture ; import + confirm `false` → `importFromJson` non appelé ; import invalide → snackbar ;
  **`defaultProfileCreated` → snackbar d'information** ; reset + confirm `false` → rien ;
  reset + confirm `true` → `resetToDefaults` ; `resetToDefaults` rejette → snackbar d'erreur.
- **ActivityGrid / Dashboard** : plus de bouton d'édition dans la card catégorie ; plus d'output
  `editCategory` ; **FAB d'ajout de catégorie toujours présent et fonctionnel**.

---

## 10. Risques

| Risque                                                                     | Mitigation                                                                                                                                                     |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Id utilisateur codé en dur (`1`) → profil introuvable après reset / import | `getUser()` lit le premier user et mémorise son id (§ 5.4)                                                                                                     |
| Écriture profil du thème qui échoue                                        | Thème visuel appliqué quand même ; erreur remontée et affichée par l'appelant                                                                                  |
| `toggleTheme` devient async → appel non attendu ailleurs                   | Seul appelant : `Header`, modifié en 12b (`onToggleTheme`) ; grep de contrôle à l'implémentation                                                               |
| Course au premier lancement (header lit le profil avant sa création)       | `getUser()` dans `App.ngOnInit` **après** `initializeDefaults()` ; fallback `account_circle`                                                                   |
| Import partiel en cas d'erreur                                             | Validation complète avant écriture + transaction Dexie (rollback)                                                                                              |
| Suppression en cascade involontaire                                        | `ConfirmDialog` destructif affichant le nombre d'activités, focus initial sur « Annuler »                                                                      |
| Signaux désynchronisés après cascade                                       | Mise à jour `categories` + `activityService.loadAll()` après commit, testé                                                                                     |
| Ancien fichier d'export rejeté                                             | Format legacy accepté explicitement, testé                                                                                                                     |
| Avatar trop lourd                                                          | Redimensionnement 128 px + plafond de longueur, revérifié à l'import                                                                                           |
| `mat-slide-toggle` qui reste « on » après refus                            | Reset explicite `event.source.checked` (§ 7.1)                                                                                                                 |
| jsdom sans canvas / `createImageBitmap` / `Notification`                   | Mocks locaux aux specs concernées                                                                                                                              |
| `CategorySidebar` mute `categoryService.categories.set(...)`               | `CategoryService` / `ActivityService` **non** passés en `asReadonly` (reporté en étape 16)                                                                     |
| Contraste du bouton destructif                                             | Tokens M3 `--mat-sys-error` / `--mat-sys-on-error`                                                                                                             |
| API dépréciées                                                             | Pas de `@angular/animations`, `NgZone`, `ChangeDetectionStrategy` ; `input()` / `output()` pour les nouveaux composants ; `matButton="…"` dans le nouveau code |

---

## 11. Critères d'acceptation

- [ ] `/settings` affiche 4 sections : Profil, Préférences, Mes catégories, Données.
- [ ] Nom (1–30 caractères, non blanc) et avatar (emoji ou image PNG/JPEG/WebP ≤ 2 Mo) enregistrés et persistants après rechargement.
- [ ] L'avatar image est stocké en data URL ≤ 128×128 et réapparaît après export → import.
- [ ] Le header affiche l'avatar du profil (emoji ou image), avec fallback `account_circle` et un `aria-label` explicite ; mise à jour immédiate après modification.
- [ ] Le thème choisi (Settings ou header) est appliqué immédiatement **et** enregistré dans `User.theme` ; il est donc présent dans l'export et restauré à l'import.
- [ ] Aucun appel à `Notification.requestPermission()` sans clic utilisateur (vérifié par test).
- [ ] Permission refusée / bloquée / non supportée → toggle à off + message explicite.
- [ ] La liste des catégories permet de créer et d'éditer (via `CategoryDialog`) et de supprimer (via `ConfirmDialog`).
- [ ] Supprimer une catégorie utilisée affiche le nombre d'activités liées ; après confirmation, catégorie **et** activités sont supprimées dans une seule transaction, dashboard et calendrier à jour sans rechargement.
- [ ] Une catégorie sans activité est supprimée après une confirmation simple.
- [ ] La card catégorie du dashboard n'a plus de bouton d'édition ; le FAB d'ajout de catégorie est conservé.
- [ ] Export : télécharge `remindme-backup-AAAA-MM-JJ.json` avec `format`, `version`, `exportedAt`, catégories, activités, profil.
- [ ] Import invalide refusé avec message, **sans aucune modification de la base** (testé).
- [ ] Import round-trip sans perte (testé, avatar inclus) ; format legacy accepté.
- [ ] Import sans profil accepté : profil par défaut créé + snackbar d'information.
- [ ] Import avec plusieurs profils refusé : « Fichier invalide : plusieurs profils trouvés ».
- [ ] Reset : après confirmation, 3 tables vidées, `remindme-theme` effacé, catégories et profil par défaut recréés, thème du profil par défaut (`dark`) appliqué ; UI rafraîchie sans rechargement.
- [ ] Import, reset et suppressions passent tous par `ConfirmDialog` ; Échap = annulation.
- [ ] `ConfirmDialog` : focus initial sur « Annuler », `role="alertdialog"`, titre et message reliés par aria.
- [ ] `UserService.currentUser` exposé en lecture seule.
- [ ] Toute erreur Dexie des nouveaux écrans est captée et affichée via `MatSnackBar`.
- [ ] Aucune nouvelle dépendance npm ; aucun accès Dexie dans un composant ; `version(1)` Dexie intacte.
- [ ] `ng lint` 0 erreur, `ng test` vert, `ng build --configuration=production` OK.

---

## 12. Décisions validées (humain)

1. **Thème** : `ThemeService` persiste aussi dans `User.theme` via `UserService`
   (`setTheme` / `toggleTheme` async ; `applyTheme` sans écriture pour import / reset). → § 5.5, 6.9, 7.9.
2. **Découpage 12a / 12b / 12c** : validé. → § 2.
3. **Catégorie utilisée** : pas de blocage. `ConfirmDialog` indiquant le nombre d'activités liées ;
   si confirmé, suppression de la catégorie **et** de ses activités dans une seule transaction Dexie,
   puis mise à jour des signaux. Catégorie sans activité : confirmation simple.
   → `CategoryService.countActivities` / `deleteWithActivities`, § 5.7, 7.2, 7.6.
4. **Reset** : efface aussi `remindme-theme` du localStorage puis applique le thème du profil par défaut. → § 7.5.
5. **Import** : `users` vide → accepté, profil par défaut créé + snackbar d'information.
   Plusieurs profils → refusé, « Fichier invalide : plusieurs profils trouvés ». → § 7.3.
6. **`asReadonly`** : uniquement `UserService` à cette étape ; `CategoryService` / `ActivityService` reportés à l'étape 16.
7. **`CategoryDialog`** (erreurs Dexie, `aria-label`) : hors périmètre, reporté à l'étape 16 (déjà dans la roadmap).
8. **Avatar dans le header** : dans le périmètre de l'étape 12, sous-étape **12b** (emoji ou image,
   fallback `account_circle`, `alt` / `aria-label`). → § 7.9.
9. **Bouton d'ajout de catégorie du dashboard** : conservé ; seul le bouton d'édition est retiré. → § 6.16.
