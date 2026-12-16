---
name: sites-private-publish
description: Build, package, save, and privately deploy an existing OpenAI Sites project, especially when its local workspace or remote repository is empty.
argument-hint: "<project-id> <project-directory>"
disable-model-invocation: true
allowed-tools: Read, Grep, Glob, Bash
---

# Sites private publish

## When to use

Use when the user asks to publish an existing OpenAI Sites project privately. Use it for empty or uninitialized source workspaces too. Do not use it to change a site's sharing policy or publish publicly without explicit authorization.

## Inputs and context

1. Confirm the requested project ID, source directory, and desired private deployment.
2. Inspect current site access, saved versions, local workspace state, remote branch availability, Node requirement, and the available Sites package helper.
3. Check Git status before edits; preserve unrelated work. Do not retain credentials in remotes or Git configuration.

## Procedure

1. Verify the project is active and determine whether private deployment is authorized by its current access state. Owner-only custom access with no groups or external visitors supported private deployment in prior rollouts; do not generalize that result without checking.
2. If source is empty and cloning shows no `main` branch, scaffold the official starter in an empty subdirectory such as `work/site`; do not scaffold at a non-empty rollout root.
3. Implement or recover the requested site. For a user-facing landing page, include responsive behavior, accessible labels, reduced-motion handling, and relevant metadata/social preview assets.
4. Install with the runtime required by the starter. If the default Node is below the declared requirement, use the bundled compatible Node and its npm CLI.
5. Run `npm run build`. Fix build errors before packaging.
6. Initialize/commit/push the exact source revision if needed. Pass authorization only per command; never add credentials to a remote URL or persistent config.
7. Package the validated project with `scripts/package-site.sh PROJECT_DIR ARCHIVE_PATH`, save one version, deploy with the private deployment capability, and poll deployment status until `succeeded`.
8. Report the production URL, commit/version/deployment identifiers when available, and the build/deployment verification.

## Efficiency plan

- Treat an unavailable Git host followed by `Remote branch main not found in upstream origin` as an empty-remote signal; pivot to local scaffolding instead of retrying clone.
- Cache the inspected project access and runtime version for the current run; rebuild only after source changes.
- Stop before any sharing-policy change, public deployment, or unresolved access state and ask for direction.

## Pitfalls and fixes

- `listen EPERM: operation not permitted 0.0.0.0:9229` during preview -> retry the preview with the needed permission and verify HTTP 200.
- `outputs` or `work` makes the scaffold target non-empty -> use an empty `work/site` child.
- Patch failure stating multiple operations target the same file -> split delete and add operations into separate patches.

## Verification checklist

- `npm run build` succeeds.
- The packaged archive comes from the validated source revision.
- Saved version points to the exact pushed commit when applicable.
- Deployment reaches `succeeded` after polling.
- Final URL and access scope match the request.
