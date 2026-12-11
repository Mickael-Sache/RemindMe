🇫🇷 Français | [🇬🇧 English](README.en.md)

# RemindMe

[![CI](https://github.com/Mickael-Sache/RemindMe/actions/workflows/ci.yml/badge.svg)](https://github.com/Mickael-Sache/RemindMe/actions/workflows/ci.yml)
![Angular](https://img.shields.io/badge/Angular-22-dd0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Angular Material](https://img.shields.io/badge/Angular_Material-M3-757575?logo=material-design&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?logo=pwa&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-tests-6e9f18?logo=vitest&logoColor=white)
![Claude Code](https://img.shields.io/badge/Claude_Code-5_agents-d97757?logo=anthropic&logoColor=white)
![License](https://img.shields.io/badge/licence-MIT-green)

> Application PWA de suivi des tâches quotidiennes avec rappels cycliques — jardin, piscine, animaux, santé et plus encore.

---

![RemindMe Dashboard Dark](docs/screenshots/dashboard-dark.png)
![RemindMe Dashboard Light](docs/screenshots/dashboard-light.png)

![RemindMe Calendar Dark](docs/screenshots/calendar-dark.png)
![RemindMe Calendar Light](docs/screenshots/calendar-light.png)

---

## 🤖 Développé avec une équipe d'agents IA

Depuis l'étape 12, RemindMe est développé avec un **pipeline de 5 agents [Claude Code](https://claude.com/claude-code)** orchestrés par une session principale. L'humain valide les plans et la vérification finale ; les agents planifient, codent, testent et relisent.

L'objectif du projet est autant l'application que **la maîtrise du pilotage d'agents** : chaque étape est mesurée, analysée, puis le workflow est ajusté.

### L'équipe

| Agent | Modèle | Rôle | Outils |
| --- | --- | --- | --- |
| Session principale | Sonnet | Orchestration uniquement : ne touche ni au code, ni aux tests, ni aux styles | — |
| [`angular-planner`](.claude/agents/angular-planner.md) | Opus | Plan d'étape : fichiers touchés, signatures, risques, critères d'acceptation | Lecture + écriture du plan |
| [`angular-implementer`](.claude/agents/angular-implementer.md) | Sonnet | Implémente le plan validé, rien de plus | Édition, terminal |
| [`test-writer`](.claude/agents/test-writer.md) | Sonnet | Tests unitaires Vitest / TestBed | Édition, terminal |
| [`reviewer`](.claude/agents/reviewer.md) | Opus | Relecture du diff : points bloquants / mineurs | Lecture seule |
| [`visual-reviewer`](.claude/agents/visual-reviewer.md) | Sonnet | Revue du rendu (bureau/mobile, clair/sombre) dans un vrai navigateur | MCP Playwright |

Règles et conventions partagées : [`CLAUDE.md`](CLAUDE.md) · Plans produits : [`docs/plans/`](docs/plans/)

### Le workflow

```mermaid
flowchart LR
    P[angular-planner<br/>Opus] --> H{Validation<br/>humaine}
    H --> I[angular-implementer<br/>Sonnet]
    I --> T[test-writer<br/>Sonnet]
    T --> R[reviewer<br/>Opus]
    R --> V[visual-reviewer<br/>Sonnet + Playwright]
    V -->|bloquant, 2 boucles max| I
    V -->|OK| C[Commit + PR]
```

Deux voies selon la taille du changement :

- **Voie normale** (fonctionnalité, logique, schéma de données) : pipeline complet ci-dessus.
- **Voie rapide** (retouche visuelle, ≤ 3 fichiers, sans logique) : implementer puis visual-reviewer, sans planner ni test-writer.

Seuls les points **bloquants** relancent une boucle de correction ; les mineurs sont arbitrés par l'humain (passe unique ou [`docs/backlog.md`](docs/backlog.md)).

### Boucle d'amélioration continue

À la fin de chaque étape : mesure de la consommation par agent (`/usage` + nombre de réponses dans les journaux de session), analyse des défauts passés entre les mailles, puis ajustement des modèles, des outils et des règles.

| Étape | Constat | Ajustement |
| --- | --- | --- |
| 12 | L'orchestrateur sur Opus, au contexte jamais vidé, est le premier poste de dépense. Il corrige lui-même du code, hors relecture. | Orchestrateur passé sur **Sonnet**, contexte propre à chaque étape ; interdiction de modifier code, tests et styles. |
| 13 | Le planner (Opus) est relancé 12 fois pour de simples retouches visuelles. Les bugs d'animation ne sont vus que par l'humain : les agents n'ont pas de navigateur. | **Voie rapide** sans planner ; planner une seule fois par étape. Ajout d'une revue visuelle via **Playwright MCP**. |
| 14 | La revue visuelle fonctionne (plus aucun défaut visuel majeur remonté par l'humain), mais le reviewer Opus + captures d'écran coûte 4× plus. Un critère d'acceptation non tenu passe. | Revue scindée : `reviewer` (code, Opus, sans Playwright) et `visual-reviewer` (rendu, **Sonnet**, seul à charger Playwright, snapshots d'accessibilité avant captures). Critère d'acceptation non tenu = bloquant. |

**Résultats observés** (en nombre de réponses de l'orchestrateur, mesure indicative car les étapes n'ont pas la même taille) : **324 → 227 → 102** entre les étapes 12 et 14, et 0 point bloquant en relecture à l'étape 14.

Le journal complet des mesures et des réglages est dans [`docs/journal-agents.md`](docs/journal-agents.md).

### Ce que ce projet m'a appris

- Spécialiser les agents (et leurs outils) coûte moins cher qu'un agent généraliste puissant.
- Le modèle le plus capable n'est utile qu'aux postes de jugement (planification, relecture).
- Un agent ne vérifie que ce qu'il peut observer : sans navigateur, le rendu reste un angle mort.
- Les règles trop larges (« tout passe par le planner ») coûtent plus cher que le problème qu'elles corrigent.

---

## Fonctionnalités

- **Dashboard** — vue synthétique par catégorie avec statut visuel de chaque activité (à jour, bientôt dû, en retard)
- **Rappels cycliques** — cycle de répétition configurable par activité (1j, 3j, 7j, 14j, 30j…)
- **Vue calendrier** — suivi visuel des activités dans le temps avec coloration par statut
- **Notifications système** — alertes natives au démarrage via la Web Notifications API
- **Thèmes light / dark** — basculement dynamique, préférence persistée
- **Responsive** — interface adaptée au mobile (navigation basse, cibles tactiles ≥ 40 px)
- **Mode offline** — données 100 % locales (IndexedDB) ; Service Worker en cours d'activation (étape 15)
- **Installable** — PWA installable sur desktop (Windows / macOS) et mobile (Android / iOS)
- **Export / Import** — sauvegarde et restauration des données en JSON

---

## Stack technique

| Couche        | Technologie                                      |
| ------------- | ------------------------------------------------ |
| Framework     | Angular 22 — Standalone Components, Signals, zoneless |
| UI            | Angular Material Design 3                        |
| Langage       | TypeScript 6                                     |
| Stockage      | IndexedDB via Dexie.js                           |
| Styles        | SCSS + CSS Custom Properties                     |
| PWA           | @angular/pwa — Service Worker + Web App Manifest |
| Notifications | Web Notifications API                            |
| Bundler       | ESBuild                                          |
| Qualité       | ESLint, Vitest + jsdom, GitHub Actions CI        |
| Accessibilité | RGAA 4.1.2                                       |

---

## Architecture

Organisation **feature-based** avec **Standalone Components** (Angular 22, zoneless).

```
src/app/
├── core/               # Services singleton, modèles, base Dexie
│   ├── db/             # Définition IndexedDB (AppDatabase)
│   ├── models/         # Interfaces TypeScript (Category, Activity, User)
│   └── services/       # ActivityService, ThemeService, NotificationService…
├── features/           # Fonctionnalités métier isolées
│   ├── dashboard/      # Écran principal (Smart component)
│   ├── calendar/       # Vue calendrier
│   └── settings/       # Profil, paramètres, catégories et données
├── layout/             # Squelette visuel (Header, Sidebar, BottomNav)
└── shared/             # Composants, pipes, directives et animations réutilisables
```

**Patterns appliqués**

- **Smart / Dumb components** — séparation logique métier / présentation
- **Lazy loading des routes** — chargement à la demande pour de meilleures performances PWA
- **Angular Signals + zoneless** — réactivité moderne sans `zone.js` ni boilerplate RxJS ; état exposé en lecture seule par les services
- **Dexie.js versioning** — migrations de schéma IndexedDB gérées proprement

---

## Démarrage rapide

### Prérequis

- [Node.js](https://nodejs.org) v22 (LTS)
- [Angular CLI](https://angular.dev/tools/cli) v22

```bash
npm install -g @angular/cli
```

### Installation

```bash
# Cloner le repo
git clone https://github.com/Mickael-Sache/RemindMe.git
cd RemindMe

# Installer les dépendances
npm install --legacy-peer-deps

# Lancer en développement
ng serve
```

L'application est accessible sur [http://localhost:4200](http://localhost:4200)

### Build production

```bash
ng build --configuration=production
```

Les fichiers compilés sont générés dans `dist/remindme/browser/`.

> Le Service Worker n'est actif qu'en mode production. Pour tester le mode offline localement :
>
> ```bash
> npx serve dist/remindme/browser
> ```

### Tests

```bash
# Tests unitaires
ng test

# Linting
ng lint
```

---

## Pipeline CI

Chaque push sur `main` ou `develop` déclenche automatiquement :

| Étape            | Commande                                          |
| ---------------- | ------------------------------------------------- |
| Installation     | `npm ci --legacy-peer-deps`                       |
| Lint             | `ng lint`                                         |
| Tests unitaires  | `ng test --watch=false`                           |
| Build production | `ng build --configuration=production`             |

---

## Roadmap

- [x] Dashboard avec statut des activités
- [x] Formulaires catégories et activités
- [x] Vue calendrier
- [x] Paramètres et profil utilisateur
- [x] Thèmes light / dark
- [x] Stockage IndexedDB (Dexie.js)
- [x] Notifications système
- [x] Pipeline CI/CD (GitHub Actions)
- [x] Animations et micro-interactions
- [x] Adaptation mobile
- [x] Workflow multi-agents IA (planification, implémentation, tests, revue de code et revue visuelle)
- [ ] PWA complète — Service Worker actif, offline et installable
- [ ] Tests unitaires complets
- [ ] Accessibilité WCAG AA

---

## Licence

Distribué sous licence MIT. Voir [`LICENSE`](LICENSE) pour plus d'informations.

---

_[Mickaël Saché](https://www.linkedin.com/in/mickaël-saché) — mickael.sache@gmail.com_
