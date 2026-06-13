#!/usr/bin/env bash
# Verification gate (Stop hook). Blocks "done" until typecheck + tests + lint pass.
# Exit 0 = allow stop. Exit 2 = block; the message on stderr goes back to the agent.
set -uo pipefail

if [ ! -f package.json ]; then
  echo "• no package.json yet — gate skipped (set up tooling in Slice 0)"
  exit 0
fi

fail=0
for script in typecheck test lint; do
  echo "→ npm run ${script}"
  # --if-present: a missing script is a no-op (exit 0), so the gate tightens
  # automatically as Slice 0 wires each script in.
  if ! npm run "${script}" --if-present --silent; then
    echo "✗ ${script} failed"
    fail=1
  fi
done

if [ "${fail}" -ne 0 ]; then
  echo "Verification gate failed — fix typecheck/test/lint before finishing this task." >&2
  exit 2
fi

echo "✓ verification gate passed"
exit 0
