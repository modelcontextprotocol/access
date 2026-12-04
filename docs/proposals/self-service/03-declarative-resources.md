# 3. Declarative infrastructure resources

[Roadmap](README.md) · Depends on [2](02-declarative-users-and-roles.md)

## Example: an extension repository

`config/resources/github/repositories/ext-example/resource.yaml`:

```yaml
description: Example MCP extension
visibility: public
managed: true
```

`config/resources/github/repositories/ext-example/access.yaml`:

```yaml
roles:
  infrastructure-wg: admin
  moderators: maintain
  members: triage
```

These are illustrative grants, not a delegation policy.

## Approach

Move GitHub repository definitions and grants to individually reviewable configuration. Start with GitHub; extend the same pattern to other providers later.

```mermaid
flowchart LR
    U[Users] --> R[Roles]
    X[Repository access grants] --> R
    X --> P[Repository]
```

Resources grant access to roles, not the reverse. Preserve existing direct-user grants where necessary. Defaults, security requirements and provider implementation remain in TypeScript.

Distinguish new managed resources, access-only management, explicit adoption, rename/transfer and archival/deletion. Never implicitly adopt resources or interpret a directory rename/removal as permission to destroy a resource. Preserve Pulumi names and lifecycle options; validate names, references and permission levels.

## Done when

- [ ] Existing repository settings and grants are preserved.
- [ ] New repositories can be defined using validated YAML.
- [ ] Settings and grants are separately reviewable.
- [ ] Semantic and mock graph comparisons show equivalent desired state; lifecycle review confirms no unintended replacement or archival.
