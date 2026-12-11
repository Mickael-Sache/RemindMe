[🇫🇷 Français](README.md) | 🇬🇧 English

# RemindMe

[![CI](https://github.com/Mickael-Sache/RemindMe/actions/workflows/ci.yml/badge.svg)](https://github.com/Mickael-Sache/RemindMe/actions/workflows/ci.yml)
![Angular](https://img.shields.io/badge/Angular-22-dd0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Angular Material](https://img.shields.io/badge/Angular_Material-M3-757575?logo=material-design&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?logo=pwa&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-tests-6e9f18?logo=vitest&logoColor=white)
![Claude Code](https://img.shields.io/badge/Claude_Code-5_agents-d97757?logo=anthropic&logoColor=white)
![License](https://img.shields.io/badge/licence-MIT-green)

> A PWA for tracking daily life activities with cyclical reminders — garden, pool, pets, health, and more.

---

![RemindMe Dashboard Dark](docs/screenshots/dashboard-dark.png)
![RemindMe Dashboard Light](docs/screenshots/dashboard-light.png)

![RemindMe Calendar Dark](docs/screenshots/calendar-dark.png)
![RemindMe Calendar Light](docs/screenshots/calendar-light.png)

---

## 🤖 Built with a team of AI agents

Since stage 12, RemindMe has been developed with a **pipeline of 5 [Claude Code](https://claude.com/claude-code) agents**, coordinated by a main orchestrating session. A human approves the plans and does the final check; the agents plan, code, test and review.

The goal of the project is as much the application itself as **learning to steer AI agents**: every stage is measured and analysed, then the workflow is adjusted.

### The team

| Agent | Model | Role | Tools |
| --- | --- | --- | --- |
| Main session | Sonnet | Orchestration only: never touches code, tests or styles | — |
| [`angular-planner`](.claude/agents/angular-planner.md) | Opus | Stage plan: files touched, signatures, risks, acceptance criteria | Read + write the plan |
| [`angular-implementer`](.claude/agents/angular-implementer.md) | Sonnet | Implements the approved plan, nothing more | Edit, terminal |
| [`test-writer`](.claude/agents/test-writer.md) | Sonnet | Vitest / TestBed unit tests | Edit, terminal |
| [`reviewer`](.claude/agents/reviewer.md) | Opus | Reviews the diff: blocking / minor issues | Read-only |
| [`visual-reviewer`](.claude/agents/visual-reviewer.md) | Sonnet | Reviews the rendering (desktop/mobile, light/dark) in a real browser | Playwright MCP |

Shared rules and conventions: [`CLAUDE.md`](CLAUDE.md) · Generated plans: [`docs/plans/`](docs/plans/)

### The workflow

```mermaid
flowchart LR
    P[angular-planner<br/>Opus] --> H{Human<br/>approval}
    H --> I[angular-implementer<br/>Sonnet]
    I --> T[test-writer<br/>Sonnet]
    T --> R[reviewer<br/>Opus]
    R --> V[visual-reviewer<br/>Sonnet + Playwright]
    V -->|blocking, 2 loops max| I
    V -->|OK| C[Commit + PR]
```

Two tracks, depending on the size of the change:

- **Standard track** (feature, logic, data schema): the full pipeline above.
- **Fast track** (visual tweak, ≤ 3 files, no logic): implementer, then visual-reviewer, with no planner or test-writer.

Only **blocking** issues trigger a fix loop; minor ones are left to the human (a single extra pass or [`docs/backlog.md`](docs/backlog.md)).

### Continuous improvement loop

At the end of each stage: measure usage per agent (`/usage` + number of responses in the session logs), analyse the defects that slipped through, then adjust models, tools and rules.

| Stage | Finding | Adjustment |
| --- | --- | --- |
| 12 | The orchestrator, running on Opus with a context never cleared, is the biggest cost. It fixes code itself, outside any review. | Orchestrator moved to **Sonnet** with a fresh context each stage; forbidden from editing code, tests or styles. |
| 13 | The planner (Opus) is relaunched 12 times for simple visual tweaks. Animation bugs are only caught by the human: the agents have no browser. | **Fast track** without the planner; planner runs once per stage. Visual review added through **Playwright MCP**. |
| 14 | Visual review works (no major visual defect reported by the human anymore), but the Opus reviewer with screenshots costs 4× more. An unmet acceptance criterion slips through. | Review split in two: `reviewer` (code, Opus, no Playwright) and `visual-reviewer` (rendering, **Sonnet**, the only agent loading Playwright, accessibility snapshots before screenshots). Unmet acceptance criterion = blocking. |

**Observed results** (orchestrator responses; indicative only, since stages differ in size): **324 → 227 → 102** from stage 12 to stage 14, and 0 blocking issues in code review at stage 14.

The full log of measurements and adjustments is in [`docs/journal-agents.md`](docs/journal-agents.md).

### What this project taught me

- Specialised agents (with specialised tools) cost less than one powerful general-purpose agent.
- The most capable model only pays off where judgement matters (planning, review).
- An agent can only check what it can observe: without a browser, rendering is a blind spot.
- Rules that are too broad ("everything goes through the planner") cost more than the problem they fix.

---

## Features

- **Dashboard** — category overview with visual status for each activity (up to date, due soon, overdue)
- **Cyclical reminders** — configurable repeat cycle per activity (1d, 3d, 7d, 14d, 30d…)
- **Calendar view** — visual activity tracking over time with color-coded status
- **System notifications** — native alerts on startup via the Web Notifications API
- **Light / dark themes** — dynamic switching, preference persisted
- **Responsive** — mobile-friendly layout (bottom navigation, touch targets ≥ 40 px)
- **Offline mode** — 100% local data (IndexedDB); Service Worker being enabled (stage 15)
- **Installable** — PWA installable on desktop (Windows / macOS) and mobile (Android / iOS)
- **Export / Import** — data backup and restore in JSON format

---

## Tech Stack

| Layer         | Technology                                       |
| ------------- | ------------------------------------------------ |
| Framework     | Angular 22 — Standalone Components, Signals, zoneless |
| UI            | Angular Material Design 3                        |
| Language      | TypeScript 6                                     |
| Storage       | IndexedDB via Dexie.js                           |
| Styles        | SCSS + CSS Custom Properties                     |
| PWA           | @angular/pwa — Service Worker + Web App Manifest |
| Notifications | Web Notifications API                            |
| Bundler       | ESBuild                                          |
| Quality       | ESLint, Vitest + jsdom, GitHub Actions CI        |
| Accessibility | RGAA 4.1.2                                       |

---

## Architecture

**Feature-based** organisation with **Standalone Components** (Angular 22, zoneless).

```
src/app/
├── core/               # Singleton services, models, Dexie base
│   ├── db/             # IndexedDB definition (AppDatabase)
│   ├── models/         # TypeScript interfaces (Category, Activity, User)
│   └── services/       # ActivityService, ThemeService, NotificationService…
├── features/           # Isolated business features
│   ├── dashboard/      # Main screen (Smart component)
│   ├── calendar/       # Calendar view
│   └── settings/       # Profile, settings, categories and data
├── layout/             # Visual shell (Header, Sidebar, BottomNav)
└── shared/             # Reusable components, pipes, directives and animations
```

**Applied patterns**

- **Smart / Dumb components** — separation of business logic and presentation
- **Lazy-loaded routes** — on-demand loading for better PWA performance
- **Angular Signals + zoneless** — modern reactivity without `zone.js` or RxJS boilerplate; state exposed read-only by services
- **Dexie.js versioning** — IndexedDB schema migrations handled cleanly

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) v22 (LTS)
- [Angular CLI](https://angular.dev/tools/cli) v22

```bash
npm install -g @angular/cli
```

### Installation

```bash
# Clone the repo
git clone https://github.com/Mickael-Sache/RemindMe.git
cd RemindMe

# Install dependencies
npm install --legacy-peer-deps

# Start in development mode
ng serve
```

The app is available at [http://localhost:4200](http://localhost:4200)

### Production Build

```bash
ng build --configuration=production
```

Compiled files are generated in `dist/remindme/browser/`.

> The Service Worker is only active in production mode. To test offline mode locally:
>
> ```bash
> npx serve dist/remindme/browser
> ```

### Tests

```bash
# Unit tests
ng test

# Linting
ng lint
```

---

## CI Pipeline

Every push to `main` or `develop` automatically triggers:

| Step             | Command                                           |
| ---------------- | ------------------------------------------------- |
| Install          | `npm ci --legacy-peer-deps`                       |
| Lint             | `ng lint`                                         |
| Unit tests       | `ng test --watch=false`                           |
| Production build | `ng build --configuration=production`             |

---

## Roadmap

- [x] Dashboard with activity status
- [x] Category and activity forms
- [x] Calendar view
- [x] User profile and settings
- [x] Light / dark themes
- [x] IndexedDB storage (Dexie.js)
- [x] System notifications
- [x] CI/CD pipeline (GitHub Actions)
- [x] Animations and micro-interactions
- [x] Mobile layout
- [x] Multi-agent AI workflow (planning, implementation, tests, code review and visual review)
- [ ] Full PWA — active Service Worker, offline and installable
- [ ] Full unit test coverage
- [ ] WCAG AA accessibility

---

## License

Distributed under the MIT license. See [`LICENSE`](LICENSE) for more information.

---

_[Mickaël Saché](https://www.linkedin.com/in/mickaël-saché) — mickael.sache@gmail.com_
