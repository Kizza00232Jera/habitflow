# CLAUDE.md — HabitFlow Project Instructions
## Read this file fully before doing anything in this project.

---

## 1. FIRST-TIME SETUP — Install Skills

Before writing any code, check if the skills directory exists:

```bash
ls .claude/skills
```

If it does NOT exist, clone the skills repo immediately:

```bash
git clone https://github.com/sickn33/antigravity-awesome-skills.git .claude/skills
```

Verify installation:

```bash
ls .claude/skills/skills/
```

You should see folders like `app-builder`, `brainstorming`, `frontend-design`, etc.

**Skills are located at:** `.claude/skills/skills/[skill-name]/SKILL.md`

**Read a skill with:** `cat .claude/skills/skills/[skill-name]/SKILL.md`

---

## 2. HOW SKILLS WORK

Skills are specialized instruction files. Before starting any task that matches a skill's domain, you MUST:

1. `cat` the relevant skill file
2. Read it fully
3. Follow its instructions for that task

You do NOT need to wait for the user to ask you to use a skill. Identify the right skill from context and apply it proactively and silently.

---

## 3. SKILLS — WHEN TO USE EACH ONE (AUTOMATICALLY)

### `app-builder`
**Path:** `.claude/skills/skills/app-builder/SKILL.md`
**Description:** Main application building orchestrator. Creates full-stack applications from natural language requests. Routes to the right sub-skills depending on what's being built.
**Use when:**
- Starting a new feature or major component from scratch
- Building a full page or module (e.g. "build the month grid", "implement the week view")
- Any time you are creating something substantial rather than editing an existing file
- When unsure which other skills to combine, start here

---

### `architect-review`
**Path:** `.claude/skills/skills/architecture/SKILL.md`
**Description:** Architectural decision-making framework. Requirements analysis, trade-off evaluation, ADR (Architecture Decision Record) documentation. Helps you evaluate competing approaches and pick the right one.
**Use when:**
- Deciding between two or more implementation approaches
- Evaluating a data model or state management strategy
- Before committing to a folder structure or module boundary decision
- When the user asks "what's the best way to structure X"
- Before making a decision that would be hard to reverse

---

### `backend-architect`
**Path:** `.claude/skills/skills/backend-dev-guidelines/SKILL.md`
**Description:** Comprehensive backend development guide. API design, database patterns, caching, error handling, Node.js best practices.
**Use when:**
- Writing any utility function, store, or data-access layer
- Designing the localStorage/persistence layer
- Building the notification scheduling logic
- Implementing the MovementLog suggestion system
- Any function that reads/writes data or handles business logic

---

### `brainstorming`
**Path:** `.claude/skills/skills/brainstorming/SKILL.md`
**Description:** Structured creative thinking before any implementation. Forces exploration of multiple approaches before picking one. MUST be used before creative work.
**Use when:**
- Before building any new component or feature — think before you code
- When the user asks for ideas or options
- Before deciding on an animation approach, layout structure, or UX interaction
- When encountering a problem that has multiple valid solutions
- Especially use before: the habit lifecycle implementation, the task move/copy flow, notification strategy

---

### `code-documentation-code-explain`
**Path:** `.claude/skills/skills/documentation-templates/SKILL.md`
**Description:** Documentation templates and structure guidelines. README, code comments, inline documentation, API docs.
**Use when:**
- Writing JSDoc comments on utility functions
- Documenting a store's shape or a component's props
- Adding inline comments to complex logic (stats calculations, date utilities, movement log)
- Writing or updating README.md

---

### `database-optimizer`
**Path:** `.claude/skills/skills/database-design/SKILL.md`
**Description:** Database design principles. Schema design, indexing strategy, ORM selection. Applies to localStorage data structures in this project.
**Use when:**
- Designing or changing any data model (Habit, Task, HabitCompletion, MovementLog)
- Optimizing how data is serialized/deserialized from localStorage
- Deciding how to structure keys and data relationships
- When adding a new data type to the app

---

### `debugger` / `debugging-strategies`
**Path:** `.claude/skills/skills/systematic-debugging/SKILL.md`
**Description:** Systematic approach to bugs and unexpected behavior. Forces structured diagnosis before proposing fixes. No guessing.
**Use when:**
- ANY bug, test failure, or unexpected behavior — read this before proposing a fix
- When something renders wrong or a calculation gives incorrect results
- When a state update doesn't trigger a re-render as expected
- When localStorage isn't persisting correctly
- When a date/calendar calculation is off

---

### `frontend-design`
**Path:** `.claude/skills/skills/frontend-design/SKILL.md`
**Description:** Creates distinctive, production-grade frontend interfaces with high design quality. Avoids generic AI aesthetics. Commits to bold, specific visual directions.
**Use when:**
- Building any UI component — read this to understand the design philosophy
- Styling a new page or card
- Choosing colors, spacing, typography, animation timing
- Making any visual decision
- This is the single most important skill for this project — the app must look premium

---

### `frontend-dev-guidelines`
**Path:** `.claude/skills/skills/frontend-dev-guidelines/SKILL.md`
**Description:** Frontend development guidelines for React/TypeScript applications. Code quality, component patterns, state management conventions.
**Use when:**
- Writing any React component
- Structuring props, hooks, or component composition
- Deciding how to split or co-locate code
- Before committing any component to the codebase
- Handling loading states, error boundaries, or async data

---

### `frontend-developer`
**Path:** `.claude/skills/skills/react-best-practices/SKILL.md`
**Description:** React and Next.js best practices. Server Components, hooks patterns, performance optimization, accessibility.
**Use when:**
- Writing hooks (`useHabits`, `useTasks`, `useStats`)
- Using `useState`, `useEffect`, `useCallback`, `useMemo`
- Optimizing re-renders in the month grid (many cells)
- Implementing scroll behavior or touch gesture handling
- Any time you write React-specific code

---

### `git-pushing`
**Path:** `.claude/skills/skills/git-pushing/SKILL.md`
**Description:** Stage, commit, and push git changes with conventional commit messages. Enforces consistent, meaningful commit history.
**Use when:**
- The user asks to commit, push, or save work to git
- After completing a build step (after each of the 7 steps in PLAN.md)
- Use conventional commit format: `feat:`, `fix:`, `chore:`, `style:`, `refactor:`
- Always stage only relevant files, write clear commit messages

---

### `progressive-web-app`
**Path:** `.claude/skills/skills/progressive-web-app/SKILL.md`
**Description:** PWA implementation patterns. Service workers, Web App Manifest, offline support, installability, push notifications.
**Use when:**
- Configuring `vite-plugin-pwa`
- Writing the web app manifest (icons, theme color, display mode)
- Implementing offline caching strategy
- Setting up notification scheduling via service worker
- Testing installability on mobile
- This is critical for Step 7 of the build plan

---

### `project-development`
**Path:** `.claude/skills/skills/writing-plans/SKILL.md`
**Description:** Structured task planning with clear breakdowns, dependencies, and verification criteria. Use to plan before executing.
**Use when:**
- Starting a new build step from PLAN.md
- The task has multiple sub-tasks that need to be ordered
- Before implementing anything that touches more than 2 files
- When unsure what order to do things in

---

## 4. GIT WORKFLOW

- **master** is the production branch. Do NOT push directly to master.
- Always create a new branch for each fix or feature: `fix/description`, `feat/description`, `refactor/description`
- Test changes locally with `npm run dev` before committing.
- When satisfied, merge to master via PR or after local review.
- Push to the working branch: `git push -u origin <branch-name>`
- **NEVER use Co-Authored-By in commit messages.**
- **NEVER use EOF/heredoc for commit messages. Always use one-liner `git commit -m "message"`.**
- Use conventional commit format: `feat:`, `fix:`, `chore:`, `style:`, `refactor:`

---

## 5. GENERAL RULES FOR THIS PROJECT

- **Always read PLAN.md** before starting any work session
- **Never skip brainstorming** before building a new component or feature
- **Design system first** — always check the color palette and typography in PLAN.md before writing any CSS
- **One step at a time** — complete and verify each build step before moving to the next
- **Never lose data** — any change to data models must be backwards-compatible with existing localStorage data
- **Mobile first** — all layouts must work on 375px width minimum before considering desktop
- **Dark theme always** — no white backgrounds anywhere, ever

---

## 6. QUICK SKILL REFERENCE

| Task type | Skill to read first |
|---|---|
| Starting a new feature | `app-builder` → `brainstorming` |
| Any UI component | `frontend-design` → `frontend-dev-guidelines` |
| Any React code | `frontend-developer` |
| Data model decision | `architect-review` → `database-optimizer` |
| Utility/store/logic | `backend-architect` |
| Something broken | `debugger` |
| Committing to git | `git-pushing` |
| PWA/offline/notifications | `progressive-web-app` |
| Planning a step | `project-development` |
| Adding comments/docs | `code-documentation-code-explain` |
