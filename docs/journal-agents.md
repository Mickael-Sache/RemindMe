# Journal des agents Claude Code — RemindMe

Suivi de la consommation et des réglages du workflow multi-agents, étape par étape.
À compléter à la fin de chaque étape.

**Méthode de mesure** :
- `/usage` (forfait Pro) attribue la consommation sur une **fenêtre glissante** (24 h avec `d`, 7 jours avec `w`), pas par session ni par étape. Les pourcentages d'une étape peuvent donc inclure la fin de la précédente.
- Mesure fiable par étape : le nombre de réponses par agent, compté dans les journaux de session (`~/.claude/projects/…/*.jsonl` et `subagents/`).

---

## Configuration en place

| Agent | Modèle | Rôle |
|---|---|---|
| Session principale | Opus 5.5 (étape 12) → Sonnet 5.5 (depuis l'étape 13) | Orchestration uniquement |
| angular-planner | Opus | Plan dans `docs/plans/etape-XX-nom.md` |
| angular-implementer | Sonnet | Implémente le plan validé (pas de tests) |
| test-writer | Sonnet | Tests Vitest |
| reviewer | Opus | Relecture du code + revue visuelle Playwright (depuis l'étape 14) |

---

## Comparatif

**Réponses comptées dans les journaux (mesure par étape)** :

| Source | Étape 12 | Étape 13 | Étape 14 |
|---|---|---|---|
| Session principale | 324 (Opus) | 227 (Sonnet) | 102 (Sonnet) |
| angular-planner | 51 | 12 lancements | 0 (plan existant) |
| reviewer | 80 | 10 lancements | **354** (7 lancements) |
| angular-implementer | 170 | 10 lancements | 53 (10 lancements) |
| test-writer | 147 | 7 lancements | 10 (2 lancements) |

**`/usage` (fenêtre glissante, à interpréter avec prudence)** :

| Source | Étape 12 | Étape 13 | Étape 14 |
|---|---|---|---|
| angular-planner | 10 % | 40 % | 29 % (reliquat de l'étape 13) |
| reviewer | 9 % | 9 % | 25 % |
| angular-implementer | 9 % | 7 % | 9 % |
| test-writer | 9 % | 7 % | 5 % |
| MCP playwright | — | — | 12 % |

---

## Étape 12 — Paramètres & Profil (09/12/2026)

**Déroulé** : découpée en 12a / 12b / 12c par le planner.

**Lancements d'agents** (16 au total) :

| Agent | Lancements | Réponses |
|---|---|---|
| angular-planner | 1 (+1 reprise) | 51 |
| angular-implementer | 7 (3 + 4 corrections) | 170 |
| test-writer | 3 | 147 |
| reviewer | 5 | 80 |
| Session principale (Opus) | — | 324 |

**Recommandations `/usage`** :
- Start fresh when you switch tasks · run `/clear` — 35 %
- See what fills your context · run `/context` — 16 %
- Check which model "angular-planner" subagents use — 10 %

**Constats** :
- 1 seul point bloquant du reviewer sur toute l'étape ; les boucles de correction ont servi à des mineurs.
- La session principale a fait elle-même du travail (corrections, CSS, ajouts au plan) hors workflow, donc sans relecture.
- Les défauts visuels n'ont été vus que par l'humain : les agents ne lancent jamais l'application.
- Poste de dépense principal : la session principale (Opus, contexte long jamais vidé), pas les agents.

**Réglages appliqués après l'étape** :
- Consignes ajoutées : validation cohérente (A), gestion des erreurs et transactions (B), état privé (C), tests robustes dans test-writer (D), LF + `.gitattributes` (E).
- Règles de workflow : la session principale ne modifie ni code, ni tests, ni styles ; seuls les bloquants déclenchent une boucle (mineurs → passe unique ou `docs/backlog.md`) ; pas de commit pendant qu'un agent tourne.
- Vérification visuelle humaine (clair + sombre) ajoutée à la définition de « terminé ».
- Sous-étape 14.0 prévue : revue visuelle par les agents avec Playwright.

---

## Étape 13 — Animations & Micro-interactions (09-10/12/2026)

**Changements testés** : session principale en Sonnet, contexte propre au démarrage, mode `acceptEdits` après validation du plan.

**Lancements d'agents** (39 au total, modèles vérifiés dans les journaux) :

| Agent | Modèle | Lancements | Réponses par lancement |
|---|---|---|---|
| angular-planner | Opus 5.5 | **12** | 5 à 87 |
| reviewer | Opus 5.5 | 10 | 5 à 26 |
| angular-implementer | Sonnet 5.5 | 10 | 4 à 39 |
| test-writer | Sonnet 5.5 | 7 | 5 à 31 |
| Session principale | Sonnet 5.5 | — | 227 (vs 324 sur Opus à l'étape 12) |

**Recommandations `/usage`** :
- Check which model "angular-planner" subagents use — 40 %
- Start fresh when you switch tasks · run `/clear` — 21 %

**Ressenti** :
- `acceptEdits` : nettement plus fluide qu'en mode manuel.
- Planner sur-utilisé : sollicité pour des retouches d'apparence bénignes, de plus en plus long à chaque fois, beaucoup de tokens pour quasiment aucun résultat.

**Bilan du reviewer** (10 passes, 13a à 13d) :
- 1 seul bloquant : un commentaire SCSS aux chiffres faux. Résolu en une boucle.
- Mineurs récurrents : commentaires inexacts (4), tests faibles (5), écarts au plan non consignés (3), état périmé si la réduction des animations est activée en cours d'animation (2).
- **Défauts les plus coûteux non vus par le reviewer**, découverts par l'humain en direct : animations quasi invisibles (13b, 13c → révision R1 du plan), espacement annulé par Material (`:last-child`), lignes qui disparaissent après ↑/↓ à cause d'`animate.leave` sous un `@for` (13d validée OK par le reviewer avec ce bug).
- Cause commune : aucun navigateur pour les agents ; jsdom n'exécute ni CSS ni animations.
- 8 tests du calendrier dépendants du fuseau horaire (diagnostiqués avec `TZ=UTC`).

**Session principale** : aucune modification de code, tests ou styles (règle respectée). Écarts de procédure : édition de la doc de pilotage (CLAUDE.md, backlog, roadmap) sur demande, Prettier sur les docs, diagnostics en lecture et exécution, une décision notée « validée » trop tôt dans le plan.

**Constats** :
- Chaque agent a tourné avec le modèle de son fichier ; aucun mélange de modèles.
- Session principale nettement plus sobre que sur Opus.
- Le poste principal s'est déplacé vers le planner : 12 lancements (contre 2 à l'étape 12).
- Cause : la règle « toute modification de plan passe par angular-planner » (ajoutée après l'étape 12) a envoyé au planner des retouches visuelles qui ne demandaient pas de plan. Règle trop large.
- Le reviewer est fiable sur le code, aveugle sur le rendu : la limite principale du système est l'absence de navigateur.

**Réglages appliqués avant l'étape 14** :
- Deux voies dans le workflow (normale / rapide), planner une fois par étape avec retouches regroupées.
- Session principale autorisée à modifier la doc de pilotage sur décision humaine et à faire des diagnostics.
- Consignes : pas d'`animate.leave` sous un `@for` déplaçable ; vérification visuelle bloquante pour les animations ; état d'animation remis à zéro sous réduction des mouvements ; API navigateur faillibles sous try/catch ; commentaires vérifiés ; écarts au plan consignés ; surcharge Material après lecture de sa règle ; tests indépendants du fuseau horaire.
- CLAUDE.md : 163 lignes après ces ajouts.

---

## Étape 14 — Adaptation mobile (10/12/2026)

**Déroulé** : 14.0 (MCP Playwright + répétition à blanc de la revue visuelle), puis 14.1 socle responsive, 14.2 dashboard, 14.3 calendrier, 14.4 paramètres, 14.5 validation visuelle. Planner non relancé (plan existant).

**Lancements d'agents** (19 au total) :

| Agent | Modèle | Lancements | Réponses |
|---|---|---|---|
| reviewer | Opus 5.5 | 7 | **354** |
| angular-implementer | Sonnet 5.5 | 10 | 53 |
| test-writer | Sonnet 5.5 | 2 | 10 |
| angular-planner | — | 0 | 0 |
| Session principale | Sonnet 5.5 | — | 102 |

**Recommandations `/usage`** :
- Start fresh when you switch tasks · run `/clear` — 19 %
- Turn off playwright when you don't need it — 12 %

**Bilan du reviewer** :
- 0 bloquant, 0 boucle de correction.
- Mais un critère du plan non tenu est passé : bouton « Fait » à 28 px pour un minimum de 40 px. La grille du reviewer ne bloquait que sous 24 px.
- Tests en échec à plusieurs reprises (37 fichiers) : commandes lancées depuis un chemin au format Git Bash au lieu du chemin Windows du projet.

**Session principale** : aucune modification de code, tests ou styles. Deux vérifications visuelles faites à la place du reviewer (1024 px, 360 px) ; dans les deux cas, le code committé différait de celui validé par le reviewer.

**Constats** :
- La revue visuelle fonctionne : plus de défaut visuel majeur remonté par l'humain.
- Son coût est élevé : le reviewer passe de ~80 à 354 réponses, sur Opus, avec Playwright (captures d'écran lourdes).
- Le planner à 29 % dans `/usage` est un reliquat de l'étape 13 (fenêtre glissante), pas une consommation de l'étape 14.
- Playwright chargé en permanence alors qu'un seul agent s'en sert.

**Réglages proposés avant l'étape 15** :
- Séparer la revue : `reviewer` (code, Opus, sans Playwright) et `visual-reviewer` (rendu, Sonnet, seul agent à disposer du MCP Playwright via `mcpServers`).
- Revue visuelle : instantané d'accessibilité pour vérifier structure et tailles, captures d'écran seulement pour la validation finale.
- Critère d'acceptation du plan non tenu = bloquant (CLAUDE.md et grille du reviewer). Cibles tactiles : 24 px minimum, 40 px pour une action principale.
- Toute retouche après verdict repasse en revue ciblée avant commit. Voie rapide : revue visuelle par `visual-reviewer` au lieu de la vérification humaine seule.
- Chemin local du projet pour lancer `ng` : dans `CLAUDE.local.md` (spécifique à la machine, non versionné), pas dans `CLAUDE.md`.
