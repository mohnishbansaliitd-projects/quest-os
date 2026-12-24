#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

MSG="${1:-Deploy QuestOS v2 update ($(date -u '+%Y-%m-%d %H:%M UTC'))}"

if [ ! -d .git ]; then
  echo "Error: git repository not initialized in $SCRIPT_DIR" >&2
  exit 1
fi

git add -A
if git diff --cached --quiet; then
  echo "No changes to commit. Pushing current HEAD to origin/main..."
else
  git commit -m "$MSG"
fi

git push origin main
echo "Deployed cleanly -> https://mohnishbansaliitd-projects.github.io/quest-os/"
