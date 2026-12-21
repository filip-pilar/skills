# Analytics methodology

Use for coverage, provenance, identity, or endpoint questions. `--details` exposes
the full inventory and daily records; ordinary JSON contains only the selected
view and its coverage. Selected totals exclude the endpoint's `Other` bucket.

## Time and counts

- Requested dates describe the API request. Returned dates describe the data
  actually present in the response.
- `first_observed` is the first invocation in returned daily telemetry, not an
  installation date.
- The inventory adds zero rows for missing names. An overflow bucket or
  missing dates can hide use. Compare `returned_day_count` with
  `requested_day_count` even if the first and last dates match.
- The endpoints expose calendar-day aggregates, not timestamps, tasks, prompts,
  activation mode, or result quality.
- `complete_for_returned_days` means at least one date was returned and no
  `Other` overflow bucket remained. It says nothing about missing dates.

## Inventory and provenance

The collector discovers standalone skills from the active Codex and Agents skill
roots, excluding project-scoped skills. It discovers plugin skills only from explicitly enabled plugins or remote
plugin roots with a current install marker. Disabled skills and stale cache-only
packages are excluded.

Installation classes are:

- `standalone_user`: a skill in a user skill root;
- `system`: a Codex system skill;
- `bundled_plugin`: a skill contributed by an OpenAI-bundled plugin;
- `runtime_plugin`: a skill contributed by an OpenAI primary-runtime plugin;
- `remote_plugin`: a skill contributed by an installed remote plugin; and
- `configured_plugin`: another explicitly enabled plugin.

Use `distribution` and installation metadata for provenance, not filesystem
paths. Keep distinct `plugin_identifier` values distinguishable; prefer manifest
display names for labels. `multiple` distributions and `mixed` invocation modes indicate differing
installations; inspect their individual metadata before recommending changes.

For a single standalone install at `~/.agents/skills/<name>/SKILL.md`,
`current_repository` uses the GitHub slug from `~/.agents/.skill-lock.json`
when the lock key, local directory and declared name agree. The upstream
folder can have a different name. Unmanaged copies, ambiguous groups and
unsupported sources have no attributed repository.
This is the recorded source of a current package. It does not prove who wrote
its content, that the files remain unmodified, or which copy produced a past call.

A remote install marker establishes that a plugin is active. It does not record
who installed it or whether it came from onboarding, a recommendation, or an
explicit install action.

## Identity

Inventory joins use exact skill names; differently named skills retain separate
counts. Telemetry IDs remain available as evidence, but the collector does not
infer renames from similar names or shared IDs.

Rows carry an `id` as well as a display name, including daily/weekly/monthly
timelines. Distinct plugin IDs remain separate even when their labels match.
Plugin-only queries skip the skill inventory. The `user`, `unobserved`,
`historical`, and `duplicates` views require skill inventory.

When a plugin aggregate has no exact join to its current contributed skills,
report the plugin count separately. Do not distribute it across the skills.

## Profile cross-check

The profile endpoint is used only for `--all-available` (to find the earliest
activity date) or `--details` (for a cross-check). Its totals can use different
ranges, caching, or aggregation from daily analytics; do not force them to reconcile.

## Endpoint drift

The endpoints are private product infrastructure. If a response schema changes
or a non-authentication failure repeats, stop and report the failing endpoint.
Inspect the installed application bundle read-only if needed. Do not probe
unrelated routes or accept a caller-supplied host.
