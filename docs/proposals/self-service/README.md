# Self-service access and infrastructure management

Routine access changes should not require a central administrator. Let maintainers and working group leads manage their own memberships and infrastructure, within centrally enforced limits.

This is a proposal for discussion, not a change to existing access or governance.

## Entity relationships

```mermaid
flowchart LR
    U[User] -->|member of| R[Role]
    N[Nested role] -->|member of| R
    X[Resource] -->|grants permission to| R
    U -->|can be an owner| O[Ownership]
    R -->|can be an owner| O
    O -->|owns| R
    O -->|owns| X
    O -->|identifies eligible approvers| A[Change authorization]
    P[TypeScript policy] -->|constrains operations and approvals| A
```

Membership determines access. Ownership identifies eligible approvers, not provider permissions. Policies determine which changes those owners can authorize.

## Example: adding a working group member

Edit `config/roles/infrastructure-wg/members.yaml`:

```yaml
users:
  - example-user
roles: []
```

The existing `owners.yaml` identifies eligible approvers:

```yaml
users: []
roles:
  - infrastructure-wg-leads
```

A protected TypeScript policy could require one eligible owner approval. The PR shows effective access changes; after authorization and merge, Pulumi applies them. No vote is needed for ordinary membership.

## How it works

```mermaid
flowchart TD
    A[Configuration PR] --> B[Validate and calculate access changes]
    B --> C[Ownership and TypeScript policies]
    C --> D[GitHub approvals]
    C -. Only when consensus is required .-> E[MCP Voting]
    D --> F[Trusted authorization check]
    E --> F
    F --> G[Protected main]
    G --> H[Pulumi]
    H --> I[GitHub / Discord / Google / Cloudflare]
```

Git is the source of truth. YAML describes desired state; TypeScript defines schemas, policies, defaults and enforcement. Resources grant permissions to roles, and roles contain users or other roles. Ownership is separate from membership and provider permissions.

## Proposed repository structure

Most contributors edit only `config/`. Protected implementation details are shown at a high level.

```text
access/
├── config/
│   ├── users/
│   │   └── example-user.yaml
│   ├── roles/
│   │   ├── core-maintainers/
│   │   │   ├── role.yaml
│   │   │   ├── members.yaml
│   │   │   └── owners.yaml
│   │   └── infrastructure-wg/
│   │       ├── role.yaml
│   │       ├── members.yaml
│   │       └── owners.yaml
│   └── resources/
│       ├── github/
│       │   └── repositories/
│       │       └── ext-example/
│       │           ├── resource.yaml
│       │           ├── access.yaml
│       │           └── owners.yaml
│       ├── discord/channels/
│       ├── google/groups/
│       └── cloudflare/applications/
├── src/                      # Protected TypeScript
│   ├── schemas/
│   ├── config/
│   ├── policies/
│   ├── effective-access/
│   ├── authorization/
│   └── …                     # Pulumi/provider code and integrations
├── scripts/
├── .github/
│   ├── CODEOWNERS
│   └── workflows/
│       ├── ci.yml
│       ├── pr-preview.yml
│       ├── preview-comment.yml
│       ├── authorize.yml
│       ├── preview.yml
│       └── deploy.yml
├── Pulumi.yaml
├── Pulumi.prod.yaml
└── README.md
```

Illustrative target, not an exhaustive inventory of existing files.

## What is self-service?

| File | Purpose | Management |
| --- | --- | --- |
| `users/*.yaml` | Verified identities | Verified onboarding / identity admins |
| `role.yaml` | Role definition | Central |
| `members.yaml` | Membership | Role owners, within policy |
| `owners.yaml` | Administrative ownership | Central |
| `resource.yaml` | Resource settings | Resource owners, within policy |
| `access.yaml` | Access grants | Resource owners, within policy |
| `src/` and workflows | Schemas, policies, enforcement and provisioning | Protected code |

An owner is eligible to approve changes; ownership does not itself grant membership or provider admin permissions. Policies define permitted operations and thresholds (one owner, multiple Core/Lead Maintainers, or automatic authorization for explicitly allowed low-risk changes). These thresholds are proposals for review, not new governance rules.

## Roadmap

```mermaid
flowchart TD
    A[1. Credential-free previews] --> B[2. Users and roles]
    B --> C[3. Resources]
    C --> D[4. Effective access]
    D --> E[5. Ownership and policies]
    E --> F[6. Secure self-service]
    F --> G[Self-service ready]
    F -. Optional .-> H[7. Automated consensus]
```

- [ ] [1. Credential-free previews](01-credential-free-previews.md) — [#292](https://github.com/modelcontextprotocol/access/pull/292)
- [ ] [2. Declarative users and roles](02-declarative-users-and-roles.md) — [#291](https://github.com/modelcontextprotocol/access/pull/291)
- [ ] [3. Declarative resources](03-declarative-resources.md)
- [ ] [4. Effective access](04-effective-access.md)
- [ ] [5. Ownership and policies](05-ownership-and-policies.md)
- [ ] [6. Secure self-service](06-secure-self-service.md)
- [ ] [7. Optional automated consensus](07-consensus-integration.md)

Each stage is independently reviewable. Preserve existing access through migrations; retain current approval requirements until the enforcement mechanism is ready.

## Boundaries

No new configuration database, custom policy language, voting platform or frontend. Existing live preview and deployment are outside the preview refactor. Do not expose privileged credentials to contributed code. Routine membership and infrastructure management must work without MCP Voting.

The proposal succeeds when ordinary changes can be made by the people responsible for them, without weakening infrastructure security or governance.
