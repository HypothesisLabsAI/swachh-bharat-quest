# Swachh Bharat Quest — Virtual Production Studio (14 Agent Roles)

This folder turns your repository into a **full-fledged production game studio** using Antigravity's native workspace skills (`.agents/skills/<role>/SKILL.md`). Because skills use **progressive disclosure**, all 14 roles stay ready in every session with **zero context bloat** — simply ask for a role by name!

---

## Studio Org Chart

| Department | Role Skill | Invoke When You Need... |
| :--- | :--- | :--- |
| **Product & Design** | [`product-manager`](./skills/product-manager/SKILL.md) | PRDs, sprint planning, user stories, Swachh Survekshan alignment |
| **Product & Design** | [`game-designer`](./skills/game-designer/SKILL.md) | 50-level XP balancing, auto-hurdle tuning, new mini-game rules & Hinglish names |
| **Product & Design** | [`ui-ux-designer`](./skills/ui-ux-designer/SKILL.md) | Layout hierarchy, HUD decluttering, mobile touch ergonomics, accessibility |
| **Product & Design** | [`art-audio-director`](./skills/art-audio-director/SKILL.md) | City 3D themes, VFX/confetti juice, Web Audio desi SFX, copyright-free audio |
| **Engineering** | [`frontend-developer`](./skills/frontend-developer/SKILL.md) | React/Vite/Tailwind features, refactoring, lazy loading, bundle optimization |
| **Engineering** | [`threejs-arcade-engineer`](./skills/threejs-arcade-engineer/SKILL.md) | `Mera Shehar 3D`, `Galli Race 3D`, `Batti Tod Mat`, `Chappal & Challan` FPS & physics |
| **Engineering** | [`backend-firebase-architect`](./skills/backend-firebase-architect/SKILL.md) | Firebase Spark Plan quotas, single-doc leaderboards, `writeBatch`, OSM Nominatim limits |
| **Quality & Security** | [`game-reviewer`](./skills/game-reviewer/SKILL.md) | Brutally honest 1–10 gamer review: fun, controls, desi humor, "does it feel like a real game?" |
| **Quality & Security** | [`code-reviewer`](./skills/code-reviewer/SKILL.md) | PR diffs, bug hunt, stale refs, dead code, `AGENTS.md` compliance |
| **Quality & Security** | [`qa-tester`](./skills/qa-tester/SKILL.md) | Full regression pass across all 7 tabs, auth/one-city lock, city JSON schema, mobile |
| **Quality & Security** | [`security-engineer`](./skills/security-engineer/SKILL.md) | Auth hardening, PBKDF2/Firebase Auth, `firestore.rules`, anti-cheat, XSS, secret leaks |
| **Release & Growth** | [`devops-release-engineer`](./skills/devops-release-engineer/SKILL.md) | Branch/PR hygiene, build gates, Vercel deploys, env vars, rollbacks |
| **Release & Growth** | [`growth-viral-strategist`](./skills/growth-viral-strategist/SKILL.md) | WhatsApp/Instagram/X hooks, City vs City rivalries, school/NGO campaigns |
| **Release & Growth** | [`community-support-lead`](./skills/community-support-lead/SKILL.md) | Player FAQs, bug triage, open-source city PR reviews, Hinglish release notes |

---

## Production Pipeline (Idea → Live Player)

```mermaid
flowchart LR
    PM["product-manager (PRD)"] --> GD["game-designer (Loop & Balance)"]
    GD --> UX["ui-ux-designer & art-audio-director"]
    UX --> ENG["Engineering (frontend / threejs / firebase)"]
    ENG --> REV["code-reviewer + security-engineer"]
    REV --> QA["qa-tester + game-reviewer"]
    QA --> OPS["devops-release-engineer (Deploy)"]
    OPS --> GROW["growth-viral-strategist + community-support-lead"]
    GROW --> PM
```

---

## Example Prompts to Run Your Studio

- **Plan a feature:** *"Act as `product-manager` and `game-designer`: write a PRD for a new Weekend Monsoon Championship event."*
- **Get a brutal review:** *"Run a `game-reviewer` audit on https://swachh-bharat-quest.vercel.app/ and give me the top 3 fun upgrades."*
- **Pre-release gate:** *"Run `code-reviewer`, `security-engineer`, and `qa-tester` on our latest changes before merging to main."*
- **Ship & announce:** *"As `devops-release-engineer`, verify the build and push `main`. Then as `growth-viral-strategist`, draft a WhatsApp & LinkedIn launch post."*
- **Handle a bug or PR:** *"As `community-support-lead`, triage this player report and review this contributor's new city JSON PR."*
