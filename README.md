# Agent Skills

Reusable workflows for Codex and Claude Code: media tools, skill analytics, and browser-traffic inspection. Skills that require a specific host are labeled below.

[Browse the skills](#skills) · [Choose how to install](#install) · [Develop locally](#development)

## Skills

### Media

| Skill | Best for |
| --- | --- |
| [`download-media`](skills/download-media/) | Choosing and downloading whole recordings or multiple video/audio clips through compact interactive controls in Codex or ChatGPT Work Local. |
| [`tldw`](skills/tldw/) | Transcribing an English recording locally, then explaining its central ideas through generated visuals in Codex. |

### Engineering and integration

| Skill | Best for |
| --- | --- |
| [`codex-skill-analytics`](skills/codex-skill-analytics/) | Cross-referencing current Codex skills with daily skill and plugin invocation analytics from the authenticated private ChatGPT backend. |
| [`web-traffic-inspector`](skills/web-traffic-inspector/) | Inspecting browser traffic and building disposable HTML proof-prototypes for observed website actions. |

## Archived skills

Archived packages live under [`legacy/skills/`](legacy/skills/).
See the [archive catalogue](legacy/README.md) for the list; they are outside the
supported public collection and its validation path.

## Install

List the collection without installing anything:

```bash
npx skills add filip-pilar/skills --list
```

Install one skill globally for your host:

```bash
npx skills add filip-pilar/skills --skill web-traffic-inspector --agent codex --global
# Or, for Claude Code:
npx skills add filip-pilar/skills --skill web-traffic-inspector --agent claude-code --global
```

<details>
<summary>More installation options</summary>

Install the entire collection for Codex in the current project:

```bash
npx skills add filip-pilar/skills --skill '*' --agent codex
```

Install several selected skills:

```bash
npx skills add filip-pilar/skills \
  --skill download-media \
  --skill tldw \
  --agent codex
```

Omit `--global` for a project-scoped install. The CLI may share one installed copy between agent destinations with symlinks; add `--copy` when you explicitly want independent copies. Use the development symlink below when you need source edits to appear live.

Be explicit about the selection: the current CLI may install every discovered skill when `--skill` is omitted. `--agent` selects an installation destination; it does not adapt host-specific tools or filter incompatible skills.

</details>

### Updating

Refresh project or global installs with:

```bash
npx skills update --project
npx skills update --global
```

Pass a skill name to select it, such as `npx skills update --global web-traffic-inspector`.
For installer behavior and further options, use the
[skills CLI documentation](https://github.com/vercel-labs/skills#skills-update).

## Compatibility and safety

Web Traffic Inspector supports Codex and Claude Code. Download Media also supports ChatGPT Work Local. Each `SKILL.md` declares its runtime requirements. Installing a skill does not select a model or supply missing tools.

Packages follow the [Agent Skills format](https://agentskills.io/specification), with host-specific invocation settings. All skills are manual-only in their supported hosts. Invoke them with `$skill-name` in Codex or `/skill-name` in Claude Code. Shared manual-only skills include both [Codex's `policy.allow_implicit_invocation: false`](https://learn.chatgpt.com/docs/build-skills#optional-metadata) in `agents/openai.yaml` and [Claude Code's `disable-model-invocation: true`](https://code.claude.com/docs/en/skills#control-who-invokes-a-skill) in `SKILL.md`. Other agents may read the format but are not covered by these invocation settings.

Review a skill and its bundled scripts before installing it. Pay particular attention to workflows that can access repositories, browsers, messages, credentials, external services, or global configuration.

| Skill | Hosts | Additional requirements or effects |
| --- | --- | --- |
| `web-traffic-inspector` | Codex, Claude Code | Browser control and local shell access with Python 3.10+; companions require Node.js 18+, and browser execution also requires `agent-browser`. |
| `codex-skill-analytics` | Codex-specific | Python 3.11+ and an authenticated local Codex installation; performs credential-safe GET requests to undocumented ChatGPT analytics endpoints that may change. Measures Codex usage only. |
| `tldw` | Codex-specific | Bundled local transcription requires Apple Silicon, macOS 14+, Python 3.10+, FFmpeg/ffprobe, and Swift 6.2+ for the first build. YouTube needs a supported JavaScript runtime and EJS. Uses built-in image generation and inline display, with a text fallback. |
| `download-media` | Codex, ChatGPT Work Local; host-specific | Local shell, Python 3.10+, yt-dlp, and FFmpeg/ffprobe; supported JavaScript runtime and EJS for YouTube. Helps set up missing tools. Inline controls require Visualize and the `window.openai` widget bridge, with text fallback when unavailable. Saves only selected media to Downloads. |

## Development

Package layout and repository rules live in [`AGENTS.md`](AGENTS.md).

### Checks

Use the smallest check relevant to the change and reuse its result:

| Command | Purpose |
| --- | --- |
| `./scripts/check-repo` | Check skill names, catalogue, README links, and file hygiene. |
| `./scripts/check-release` | Repository checks plus current `npx skills` discovery and release-state verification. |

Documentation changes need content and link review. Package, catalogue, and shared
tooling changes need `check-repo`, which uses Git and Python 3's standard library
without credentials or external services.

Check executable changes with targeted temporary fixtures. For skill behavior,
rerun a representative workflow from the request, supplied files, or examples and
inspect its outcome; usage counts do not establish quality. For host-compatibility
changes, check discovery and invocation metadata in each supported host, including
manual-only exclusion from automatic selection. Distinguish these checks from a
completed workflow in that host. Keep evidence outside packages. Live-provider,
OAuth, browser, installation, and publication checks need applicable authorization.

`check-release` uses the current `npx skills` CLI and requires network access and a
clean worktree; use `--allow-dirty` only for local rehearsal. After an authorized
push, verify public discovery and the default branch against the local commit:

```bash
./scripts/check-release --remote filip-pilar/skills
```

### Test a skill while editing it

For routine behavior checks, invoke the source `SKILL.md` by its absolute path in
the target host. To check project discovery with live source edits, start from the
repository root and create a disposable project:

```bash
skill_sandbox=$(mktemp -d)
mkdir -p "$skill_sandbox/.agents/skills" "$skill_sandbox/.claude/skills"
ln -s "$PWD/skills/web-traffic-inspector" "$skill_sandbox/.agents/skills/web-traffic-inspector"
ln -s "$PWD/skills/web-traffic-inspector" "$skill_sandbox/.claude/skills/web-traffic-inspector"
cd "$skill_sandbox"
```

Start Codex or Claude Code there. Confirm discovery and explicitly invoke
`$web-traffic-inspector` or `/web-traffic-inspector`, respectively. This adds the chosen source skill to that
project; globally installed skills may still be available and can take precedence.

Use the normal installer and `skills update` when testing the copied or published installation path instead.

## License

Licensed under the [MIT License](LICENSE).
