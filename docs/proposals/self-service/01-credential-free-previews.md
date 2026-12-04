# 1. Credential-free infrastructure previews

[Roadmap](README.md) · Implementation: [#292](https://github.com/modelcontextprotocol/access/pull/292)

## Example: PR preview

```text
+ GitHub team membership: infrastructure-wg / example-user
~ GitHub repository: ext-example (description)
- Discord role membership: old-user / infrastructure-wg
```

A contributor sees an advisory desired-resource diff, even on a fork PR.

## Approach

PRs need infrastructure feedback without access to production credentials or Pulumi state.

```mermaid
flowchart LR
    A[Base revision] --> C[Mock Pulumi graph]
    B[Proposed merge] --> D[Mock Pulumi graph]
    C --> E[Resource diff]
    D --> E
    E --> F[Summary and PR comment]
```

Run the actual Pulumi program with SDK mocks and synthetic provider configuration. Record deterministic resource identifiers, inputs, explicit dependencies and supported lifecycle options. Compare additions, removals and changes.

Run both revisions in network-disabled containers without infrastructure credentials. Publish bounded advisory output through a separate default-branch workflow that never executes PR code. Treat artifacts as untrusted and bind results to the relevant revisions.

## Done when

- [ ] All managed integrations are represented and repeated runs are deterministic.
- [ ] Tests cover resource additions, removals and modifications.
- [ ] Fork PRs receive feedback; verify comment publishing after the workflow reaches main.
- [ ] No provider credentials or production state are needed.
- [ ] Existing live preview and deploy workflows are unchanged.

This is a desired-resource comparison, not a live-state preview, replacement analysis or trusted authorization check.
