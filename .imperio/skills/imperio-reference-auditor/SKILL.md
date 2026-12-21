---
name: imperio-reference-auditor
description: Run the repository's Google/Gemini migration reference scan when reviewing migration progress, package dependencies, links, registry settings, release workflows, or cloud infrastructure. Use this before claiming the project is fully migrated.
---

# Imperio Pro reference auditor

When the user asks about migration status, Google or Gemini references, packages, dependencies, links, extensions, release configuration, or cloud infrastructure:

1. From the repository root, run `node scripts/scan-provider-references.mjs`.
2. For line-by-line references, run `node scripts/scan-provider-references.mjs --details`.
3. Run `node scripts/audit-imperio-migration.mjs` when assessing overall migration status.
4. Report the scanner's `WARN` lines with file paths and explain which settings need repository or cloud account access to verify.
5. Treat `WARN` as requiring review, not proof of a broken service. In particular, confirm private registry variables and tokens in GitHub, and confirm Cloud Build access to Artifact Registry with the project owner.
6. Distinguish active Gemini API/Google Cloud integrations and compatibility paths from stale Imperio Pro branding. Do not rename APIs, secrets, config directories, telemetry fields, or package integrations solely because their names contain `Gemini` or `Google`; first trace their consumers and migration impact.
7. Do not install packages or build the project as part of this audit unless the user explicitly asks.

The scan is a repository text scan, so disclose that ignored/untracked files, binary contents, and settings stored only in external accounts are outside its coverage.
