---
name: update-plan
description: Update the living plan documents in Plan/ when a decision, scope, data model, tech choice or milestone changes, or when implementation reveals the plan is wrong. Use whenever code is about to deviate from the plan, when the user decides something new, or when a milestone or decision point is completed.
---

# Update the plan

The files in `Plan/` must always describe what we are actually building. This skill keeps them true.

## When

- The user decides something that differs from the plan.
- Implementation shows a plan assumption is wrong or missing.
- A milestone finishes or a roadmap decision point is resolved (for example the Milestone 0 pass rate).
- A new dependency, data source, edge dimension or field is introduced.

## Steps

1. **Agree first.** State what the plan says now, what should change and why. Do not edit plan files until the user agrees. Recording a result the user already knows (a finished milestone, a measured pass rate) needs no extra agreement.
2. **Find every place it appears.** Search `Plan/` for the affected term. The same fact often lives in several files:
   - Data model and edge dimensions: `MVP_SPEC.md`, `AI_ARCHITECTURE.md` (judge output, provenance model), `ARCHITECTURE.md` (day-one rules).
   - Stack and infrastructure: `ARCHITECTURE.md`, `TECH_RESEARCH.md`, `IMPLEMENTATION_ROADMAP.md`.
   - Scope: `PROJECT_VISION.md` (out of scope), `MVP_SPEC.md` (in/out), `IMPLEMENTATION_ROADMAP.md`.
   - Model usage and limits: `AI_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md`, `ARCHITECTURE.md`, and the usage log in the active `milestones/milestone-N.md`.
   - Progress: the active `milestones/milestone-N.md` holds steps, checkboxes and open decisions; `IMPLEMENTATION_ROADMAP.md` holds the active milestone and decisions taken. Do not copy a fact into both.
3. **Edit in place.** Rewrite the affected text so it states the current truth. Do not append "UPDATE:" notes or leave the old statement standing next to the new one. If the reason for a reversal is worth keeping, give it one sentence where the decision is stated.
4. **Update the date line** at the top of each file you changed.
5. **Check `.claude/CLAUDE.md`.** If the change touches the summary, stack, milestone order, working rules or current state there, update it in the same change.
6. **Keep it short.** Match the existing style: direct, concrete, tables where they already exist. Do not grow the documents; replace text rather than adding to it.
7. **Ship it with the code.** A plan change that accompanies an implementation goes in the same branch and PR. A plan-only change gets its own `plan/…` branch. Either way, follow `ship-change`: no commit without approval.

## Do not

- Change research records after the fact: `COMPETITOR_ANALYSIS.md` and the dated findings in `TECH_RESEARCH.md` are snapshots. Add a new dated finding rather than rewriting an old one, unless it was simply wrong.
- Expand scope through the plan. Anything listed as out of scope stays out until the user says otherwise.
