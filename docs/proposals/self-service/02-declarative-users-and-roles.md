# 2. Declarative users and roles

[Roadmap](README.md) · Depends on [1](01-credential-free-previews.md) · Implementation: [#291](https://github.com/modelcontextprotocol/access/pull/291) (revise the draft to YAML)

## Example: a working group member

`config/users/example-user.yaml`:

```yaml
github: example-user
githubUserId: 12345678
discord: "123456789012345678"
firstName: Example
lastName: User
```

`config/roles/infrastructure-wg/role.yaml`:

```yaml
description: Infrastructure Working Group
github:
  team: infrastructure-wg
discord:
  role: infrastructure working group (synced)
```

`config/roles/infrastructure-wg/members.yaml`:

```yaml
users:
  - example-user
roles: []
```

## Approach

Split monolithic user and role definitions into files that can be reviewed independently. Keep the existing typed provisioning interfaces during the migration.

Use stable filename/directory identifiers, independent of changes to provider identities. Preserve intentionally separate accounts. Ownership is added in [5](05-ownership-and-policies.md).

## Inheritance

The granting role lists nested roles. For example, `working-groups/members.yaml`:

```yaml
users: []
roles:
  - id: infrastructure-wg
    platforms:
      - github
      - discord
```

Preserve existing provider semantics, including Workspace provisioning eligibility inherited via GitHub relationships. Discord-only edges must not create GitHub access; do not introduce inheritance for direct-only grants.

## Validation and migration

Use TypeScript runtime schemas (Zod) and inferred types. Discover files automatically. Bound parser input and reject duplicate YAML keys, aliases, custom tags, unknown fields, unsafe paths/symlinks and unexpected files. Validate unique identities (including normalized provider IDs and generated Workspace addresses), references, memberships, provider identifiers, cycles and multiple GitHub parents.

Keep `MEMBERS` and `ROLES` compatible. Compare all evaluated identity fields, direct memberships, role definitions and inheritance against the original configuration; coordinate with roster changes such as [#252](https://github.com/modelcontextprotocol/access/pull/252).

## Done when

- [ ] Existing identity and provisioning fields, roles and memberships are preserved.
- [ ] Invalid configurations fail with useful errors and regression tests.
- [ ] Reproducible semantic comparison and mock preview show no unintended changes.
- [ ] No change to administrative authority or existing access policies.
