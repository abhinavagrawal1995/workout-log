# Beads (Issue Tracker)

This project uses `bd` (beads) for issue tracking. The agent must use it autonomously — all discovered work, bugs, and features get tracked here.

## When to Create Issues
- Bug discovered during review or testing → `bd create "..." -t bug`
- Feature requested by user → `bd create "..." -t feature`
- Future work identified but not in scope → `bd create "..." -t feature -p 2`
- Technical debt or cleanup needed → `bd create "..." -t chore`

## When to Close Issues
- After the fix is verified and committed → `bd close <id>`
- Close immediately after completing work, not in batches

## When to Query
- Start of session: `bd list` to see open work
- Before committing: check if any open issues are addressed by the changes
- After aspect reviews: create issues for all findings, close the ones you fix

## Commands
```bash
bd list                    # Open issues
bd list --status ALL       # All issues including closed
bd create "title" -t bug   # Create bug (types: bug, feature, task, chore, epic)
bd create "title" -t feature -p 2 -d "description"  # With priority and description
bd close <id>              # Close completed issue
bd show <id>               # View issue details
bd status                  # Overview counts
bd ready                   # Issues ready to work on
```

## Rules
- Do NOT track operational steps (deploy, push, commit) — use todo_list for those
- DO track all discovered bugs, features, improvements, and future work
- Priorities: P0 = critical, P1 = important, P2 = nice to have
- Keep descriptions concise — what and why, not how
- Use `--silent` flag when creating multiple issues to reduce output noise
