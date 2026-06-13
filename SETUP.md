# Flight Board — workflow kit

This folder is the **workflow layer** for the demo, not the app. It's what the AI Workflow Setup
Service installs on a client's repo. The Node app itself gets built by the agent, slice by slice,
through the loop — so the git history shows the work.

The method this implements: `../../brain/project-status/ai-workflow-loop.md` (the Targeted Task Loop).
The slice plan: `specs/backlog.md`.

## What's here
- `.devcontainer/` — Docker env (Node/TS + Claude Code). The agent runs **inside** this, isolated.
- `CLAUDE.md` — pruned project memory: stack, the loop rules, architecture, constraints.
- `.claude/settings.json` — scoped permissions + a Stop hook that runs the verification gate.
- `.claude/hooks/verify.sh` — the gate: typecheck + test + lint must pass before a task can finish.
- `.claude/skills/` — `plan-task`, `tdd-implement`, `review-diff` (the loop, encoded).
- `specs/` — `spec-template.md`, `backlog.md`, and the filled `slice-0.md` / `slice-1.md`.
- `.env.example` — config (home coords / radius / poll interval). Copy to `.env`, set your values.

## Phase A — foundation (once)
1. `mkdir flight-board && cd flight-board && git init`
2. Copy everything in this folder into the repo root.
3. `cp .env.example .env` and set your coordinates.
4. Open the repo in the devcontainer ("Reopen in Container", or `devcontainer up`).
5. `git add -A && git commit -m "chore: workflow scaffold"`

## Phase B — run the loop (repeat, one slice per session)
For each slice, in a **fresh** Claude Code session inside the container:
1. Hand it the spec: "Work `specs/slice-0.md`. Use the plan-task skill." (one slice only)
2. Review and approve the plan it returns. ← your checkpoint
3. Let it implement (tdd-implement). The Stop hook gate runs typecheck + test + lint.
4. Review the diff (review-diff prepares the summary). Accept — or `git reset --hard` and restart.
5. Commit. `/clear`. Next slice.

Demo proof = Slice 0 + Slice 1 through the full loop, visible in `git log`.
