# Specs

Only the specs of unfinished work live here. The pull request that finishes the work deletes its folder, and a decision that future work reuses goes to [docs/decisions](../decisions/README.md).

When a code comment or an old record names a folder that is not here, read it from Git at the repository root:

```sh
spec=docs/specs/<folder>/spec.md
git show "$(git log -1 --diff-filter=D --format=%h -- "$spec")^:$spec"
```
