#!/usr/bin/env bash
set -euo pipefail

SKILL_DIR="${HOME}/.claude/skills/pharos-stylus-skill"
REPO_URL="https://github.com/pharosnetwork/pharos-stylus-skill"

echo "Installing pharos/stylus skill..."

if command -v gh &>/dev/null; then
  gh skill install pharosnetwork/pharos-stylus-skill 2>/dev/null || true
fi

# Universal fallback: clone to Claude Code skills directory
if [ ! -d "$SKILL_DIR" ]; then
  git clone --depth=1 "$REPO_URL" "$SKILL_DIR"
  echo "Installed to $SKILL_DIR"
else
  git -C "$SKILL_DIR" pull --ff-only
  echo "Updated $SKILL_DIR"
fi

# Additional agent paths
for ALT_DIR in \
  "${HOME}/.codex/skills/pharos-stylus-skill" \
  "${HOME}/.gemini/skills/pharos-stylus-skill" \
  "${HOME}/.cursor/skills/pharos-stylus-skill"; do
  if [ -d "$(dirname "$ALT_DIR")" ]; then
    ln -sfn "$SKILL_DIR" "$ALT_DIR" 2>/dev/null || true
    echo "Linked to $ALT_DIR"
  fi
done

echo "Done. pharos/stylus skill is ready."
