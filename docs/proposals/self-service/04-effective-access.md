# 4. Effective-access calculation

[Roadmap](README.md) · Depends on [2](02-declarative-users-and-roles.md) and [3](03-declarative-resources.md)

## Example: effective access diff

```text
+ example-user: GitHub python-sdk (maintain)
  via python-sdk → sdk-maintainers
+ example-user: Discord SDK maintainers role
- another-user: GitHub ext-example (push)
```

## Approach

A membership change can grant access across several providers. File diffs alone cannot show its security impact.

Calculate deterministic effective managed access from the trusted base and proposed configuration, including transitive membership and identity remapping.

| Provider | Calculate |
| --- | --- |
| GitHub | Nested teams, repository permissions, organization roles |
| Discord | Direct/implied roles, managed role and channel permissions |
| Google Workspace | Groups, provisioning and SSO eligibility |
| Cloudflare | Managed app access and team-based sign-in eligibility |
| npm / PyPI | Declared publishing access; mark manually managed grants |

Show the source and inheritance path of grants. Report identity changes even when memberships are unchanged. Clearly distinguish desired managed access from unmanaged or unknown live state; do not claim a complete live permissions audit.

## Done when

- [ ] Machine-readable and human-readable diffs explain who gains/loses access and why.
- [ ] Tests cover provider-specific inheritance, overlapping grants and identity changes.
- [ ] Indirect escalation and unknown/unmanaged access are visible to policy evaluation.
