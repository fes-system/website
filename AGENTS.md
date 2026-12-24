# Working in the website repository

The shared rulebook is
[AGENTS.md in fes-system/fes](https://github.com/fes-system/fes/blob/main/AGENTS.md#pr-workflow-lanes-merge-gate-review-stacks-hil-ops):
lanes, merge gate, review, stacks and merge authority. It applies here, with
the differences below. PRs go into `main`.

## Handing a PR to Lander

Finish the `@codex review` cycle, mark the PR ready, add `lane:lander`, and
comment what was checked and what is left. `lane:deano` keeps Lander off a PR.

## Merge gate here

- **CI:** `CI` is green on the exact head. It builds the site and checks its
  links.
- **HIL:** N/A.

## What a merge does

**A merge to `main` puts the site live** on https://fes-system.org within a few
minutes ([deploy/README.md](deploy/README.md)). Look at the changed pages with
`npm run preview` before handing over, and put a screenshot in the PR when the
layout changes. Never push to `deploy`: the Deploy workflow owns it.
