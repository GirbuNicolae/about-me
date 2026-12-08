#!/usr/bin/env bash
# Installed by claude-pr (github.com/GirbuNicolae/ai-tools/tree/main/packages/claude-pr). Re-run its install.sh to update.
# Send Claude a task from your terminal; it runs in GitHub Actions and opens a PR.
# Usage: ./scripts/ask-claude.sh "task description" [base-branch]   (base defaults to the repo default branch)
# Needs: gh CLI logged in (gh auth login). Repo defaults to the current checkout's origin;
# override with REPO=owner/name.
set -euo pipefail
prompt="${1:?usage: ask-claude.sh \"task\" [base-branch]}"
repo="${REPO:-$(gh repo view --json nameWithOwner -q .nameWithOwner)}"
default="$(gh repo view "$repo" --json defaultBranchRef -q .defaultBranchRef.name)"
base="${2:-$default}"
# Always run the workflow from the default branch: claude-code-action refuses workflow files
# that differ from the default branch copy.
gh workflow run claude-task.yml --repo "$repo" --ref "$default" -f prompt="$prompt" -f base="$base"
echo "Queued. Follow it with:  gh run watch --repo $repo \$(gh run list --repo $repo --workflow claude-task.yml -L1 --json databaseId -q '.[0].databaseId')"
