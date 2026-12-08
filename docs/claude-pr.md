<!-- Installed by claude-pr (github.com/GirbuNicolae/ai-tools/tree/main/packages/claude-pr). Re-run its install.sh to update. -->
# claude-pr: talk to Claude from anywhere, get pull requests back

Drop-in package for any GitHub repository. Every channel ends the same way: Claude works on the repo
and the result lands as a branch + pull request you review and merge. Claude never merges.

| Channel | Where Claude runs | How you talk to it |
|---|---|---|
| **@claude on GitHub** | GitHub Actions | Comment `@claude ...` on an issue/PR (web, mobile app, or email reply to a notification) |
| **Task from any tool** | GitHub Actions | `scripts/ask-claude.sh "..."`, Actions → *Claude task* → Run workflow, or an HTTP POST from Shortcuts/Zapier/n8n/Slack/curl |
| **Claude Code on the web / app** | Anthropic cloud | claude.ai/code or the Claude mobile/desktop app, pick the repo |
| **Your own machine** | Your computer | `claude` in a terminal, or from phone/web via Remote Control |

## What gets installed

| File in your repo | Purpose |
|---|---|
| `.github/workflows/claude.yml` | `@claude` mentions in issues, PRs, comments and reviews |
| `.github/workflows/claude-task.yml` | Prompt in (dispatch / HTTP) → Claude edits → workflow commits and opens a PR |
| `scripts/ask-claude.sh` | Queue a task from your terminal |
| `docs/claude-pr.md` | This guide |

## Install into a repo

From a clone of `ai-tools`:

```bash
packages/claude-pr/install.sh /path/to/your-repo --configure
```

`--configure` uses the `gh` CLI (logged in with admin rights on the repo) to:
- set the Claude secret if missing (`CLAUDE_CODE_OAUTH_TOKEN` from `claude setup-token`, or `ANTHROPIC_API_KEY`), prompting for the value without echoing it;
- allow Actions to write and to open pull requests;
- turn on auto-delete of merged PR branches.

Leave `--configure` off to only copy the files. Re-running updates the installed files and skips files
it didn't create (use `--force` to overwrite those).

Then, once per repo:
1. Install the Claude GitHub App on the repo: https://github.com/apps/claude
2. Commit the files and merge them into the **default branch**. The action only runs a workflow file
   identical to the default-branch copy, so it can't be tried from a feature branch.

### Manual configuration (instead of `--configure`)

- Secret: Settings → Secrets and variables → Actions → `CLAUDE_CODE_OAUTH_TOKEN` (run `claude setup-token`
  locally) **or** `ANTHROPIC_API_KEY` (console.anthropic.com).
- Settings → Actions → General → Workflow permissions → **Read and write** and
  **Allow GitHub Actions to create and approve pull requests**.
- Optional: Settings → General → **Automatically delete head branches**.

## Using it

**Terminal**
```bash
scripts/ask-claude.sh "add input validation to the signup endpoint"
scripts/ask-claude.sh "fix the flaky date test" release/1.2   # PR into another base branch
```

**GitHub app / web**: Actions → *Claude task* → Run workflow → type the prompt.

**@claude**: open an issue or comment on a PR with `@claude ...`. Claude replies in the thread and pushes
a `claude/...` branch with a link to open the PR.

**Any HTTP-capable tool** (iOS/Android Shortcuts, Zapier, n8n, Make, Slack Workflow, Raycast, curl):
create a fine-grained PAT limited to the repo with *Contents: Read and write*, then:
```bash
curl -X POST https://api.github.com/repos/OWNER/REPO/dispatches \
  -H "Authorization: Bearer $GITHUB_PAT" -H "Accept: application/vnd.github+json" \
  -d '{"event_type":"claude-task","client_payload":{"prompt":"update the README table"}}'
```
`client_payload.base` optionally picks the PR base branch (default: the repo's default branch).

Each task run creates `claude/task-<run id>`, lets Claude edit files, then commits and opens a PR with
Claude's summary as the description. No changes → no PR (the summary is on the run page).

## Running on your own machine

Actions and cloud sessions can't reach your local tools, simulators or VPN. For that:

```bash
npm install -g @anthropic-ai/claude-code
cd /path/to/your-repo && claude
```

- **Control it from your phone/browser**: in the Claude desktop app enable Settings → Claude Code →
  Remote Control and choose the folder (or run `claude remote-control` there).
- **PRs from the host**: `gh auth login` once, then ask Claude to "commit on a branch and open a PR".
- Keep a `CLAUDE.md` in the repo: Actions, cloud and local sessions all read it.

## Safety notes

- Only users with write access can trigger `@claude` or the task workflow; `repository_dispatch` needs a
  token with write access to the repo.
- Claude never merges: every change arrives as a PR for you to review.
- In the task workflow Claude can only read/edit files and run `npm test` / `npm run`; commit, push and
  PR creation are done by a fixed workflow step, not by the model.
- PRs opened with the workflow's `GITHUB_TOKEN` don't trigger other workflows (GitHub rule). If you need
  CI on them, give the final step a GitHub App or PAT token instead of `GITHUB_TOKEN`.
