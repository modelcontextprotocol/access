# Self-service access and infrastructure management

Let maintainers and working group leads manage their own memberships and infrastructure through GitHub PRs, without waiting for a central administrator for every routine change.

**YAML describes desired state. Protected TypeScript decides what is allowed. Pulumi applies authorised changes.** Formal voting is optional and only used where governance requires consensus.

Proposal for discussion; no changes to existing access or governance are made by this document.

## 1. Target architecture

![Target architecture: users, roles, resources and owners in YAML; protected TypeScript and Pulumi manage infrastructure.](target-architecture.svg)

| Concept | Purpose |
| --- | --- |
| User | Verified identity across providers |
| Role | Users and nested roles; provider-specific membership |
| Resource | Infrastructure settings and access grants |
| Owner | Existing user or role eligible to approve changes |
| Policy | Protected rules defining allowed operations and approval requirements |

Ownership does not itself grant membership or infrastructure permissions.

## 2. Repository structure

Most contributors only need to edit files under `config/`.

```text
access/
├── config/                          # Declarative YAML
│   ├── users/
│   │   └── example-user.yaml
│   ├── roles/
│   │   ├── infrastructure-wg/
│   │   │   ├── role.yaml
│   │   │   ├── members.yaml
│   │   │   └── owners.yaml
│   │   ├── infrastructure-wg-leads/
│   │   └── …
│   └── resources/
│       ├── github/repositories/
│       │   └── ext-example/
│       │       ├── resource.yaml
│       │       ├── access.yaml
│       │       └── owners.yaml
│       ├── discord/channels/
│       ├── google/groups/
│       └── cloudflare/applications/
├── src/                             # Protected TypeScript
│   ├── schemas/
│   ├── config/
│   ├── policies/
│   ├── effective-access/
│   ├── authorization/
│   └── …                            # Existing Pulumi/provider code
├── .github/                         # Protected workflows and CODEOWNERS
├── Pulumi.yaml
└── …
```

Illustrative target structure; start with GitHub resources and extend to other providers incrementally.

## 3. Configuration by example

### Users

One stable identifier per user; provider identities can change without renaming the file.

`config/users/example-user.yaml`

```yaml
github: example-user
githubUserId: 12345678
discord: "123456789012345678"
firstName: Example
lastName: User
```

### Roles and membership

`config/roles/infrastructure-wg/role.yaml`

```yaml
description: Infrastructure Working Group
github:
  team: infrastructure-wg
discord:
  role: infrastructure working group (synced)
```

`config/roles/infrastructure-wg/members.yaml`

```yaml
users:
  - example-user
roles: []
```

Adding a member is a small edit to this file. A role can also contain other roles. For example, the parent role can inherit Infrastructure WG members only for the specified platforms:

`config/roles/working-groups/members.yaml`

```yaml
users: []
roles:
  - id: infrastructure-wg
    platforms:
      - github
      - discord
```

Preserve existing provider-specific inheritance, including Workspace provisioning eligibility via GitHub relationships. Discord-only inheritance must not grant GitHub access; direct-only grants must remain direct-only.

### Resources and access

`config/resources/github/repositories/ext-example/resource.yaml`

```yaml
description: Example MCP extension
visibility: public
managed: true
```

`config/resources/github/repositories/ext-example/access.yaml`

```yaml
roles:
  infrastructure-wg: admin
  moderators: maintain
  members: triage
```

The resource declares which roles receive which permissions. Preserve existing direct-user grants where needed. These example permissions do not imply that an owner can grant them.

### Owners

The same ownership format applies to a role or a resource.

`config/roles/infrastructure-wg/owners.yaml`

```yaml
users: []
roles:
  - infrastructure-wg-leads
```

An existing lead may approve a membership change if policy allows it. Owners are resolved from the trusted base, using direct role membership by default. Empty or missing ownership means central administration only.

## 4. Delegation and policies

![Ownership defines eligible approvers; policies define permitted operations; the authorisation engine evaluates both.](ownership-and-policies.svg)

| What changes? | Who can manage it? |
| --- | --- |
| User identities | Verified onboarding / identity admins |
| Role definitions | Central maintainers |
| Ordinary role membership | Role owners, within policy |
| Resource settings and access | Resource owners, within policy |
| Ownership and administrative authority | Central maintainers |
| Schemas, policies, workflows, defaults | Protected TypeScript / central review |

Policies should maximise delegation where it is safe, without allowing contributors to change their own guardrails.

Illustrative TypeScript policy primitives:

```ts
// Ordinary membership
minApprovals(1, roleOwners(roleId));

// Higher-risk changes
allOf(
  minApprovals(2, CORE_MAINTAINERS),
  minApprovals(1, LEAD_MAINTAINERS),
);
```

**Proposed approval requirements** (for review, not new governance rules):

| Operation | Requirement |
| --- | --- |
| Explicitly permitted low-risk changes | Automatic authorisation |
| Ordinary membership | One eligible role owner |
| Compliant experimental repository creation | Authorised facilitator |
| Routine resource access/settings | Resource owner, within limits |
| Privileged identity or repository admin grant | Two Core Maintainers |
| Inheritance or ownership changes | Central approval |
| Organisation-wide security changes | Core and Lead approval |
| Formal governance decisions | Applicable consensus policy |

Support role-specific minimum approvals, combined requirements, and majority, supermajority or unanimity when applicable. Define the electorate, denominator and whether one person can satisfy multiple requirements. Mandatory security defaults apply regardless of approver; unknown operations fail closed.

## 5. What a contributor sees

A PR adding an existing user to a working group should expose both the infrastructure diff and the effective access impact.

**Infrastructure preview** — desired-resource changes:

```diff
+ GitHub team membership: infrastructure-wg / example-user
+ Discord role membership: example-user / infrastructure-wg
```

**Effective access** — who gains or loses permissions, and why:

```diff
+ example-user: GitHub ext-example (admin)
  via infrastructure-wg
+ example-user: Discord Infrastructure WG role
```

The admin grant in this illustrative example requires the higher-risk policy above; a seemingly ordinary membership edit must not bypass it. For ordinary WG permissions, the authorisation check could instead report:

```text
Required: one existing role owner
Review: approved by eligible WG lead
Authorisation: PASS
Voting: not required
```

Calculate effective managed access for GitHub (teams, repos, organisation roles), Discord (roles and channels), Workspace (groups, provisioning and SSO), Cloudflare (app access), and declared npm/PyPI publishing grants. Explain inheritance paths, overlapping grants and identity remapping. Mark unmanaged or unknown access explicitly.

The mock preview is advisory: it compares desired resources, not live state or replacement risk. It is not an authorisation check or a complete live permissions audit.

## 6. Authorisation and deployment

![Self-service request, policy evaluation, GitHub approvals or formal consensus, trusted verification and deployment.](authorization-workflow.svg)

Use a trusted required GitHub check. Evaluate the proposed change against protected base configuration and code, including effective access and administrative authority. Apply changes only from protected main.

| Guardrail | Enforcement |
| --- | --- |
| No privilege escalation | Evaluate indirect access and changes to owner-bearing roles; no self-approval or newly appointed owners approving their own change. |
| Trusted identity | Verified numeric GitHub IDs mapped to stable people; multiple accounts cannot supply multiple approvals. |
| Valid approval evidence | Reject withdrawn, conflicting or stale reviews; bind evidence to the candidate or verified semantic change. Revalidate the final merge candidate and changes to the base. |
| Protected execution | Untrusted PR code never receives production credentials or state. Policies, schemas, dependencies and workflows cannot be replaced by the PR they authorise. |
| Safe infrastructure lifecycle | Never implicitly adopt, rename, transfer, archive or delete resources; preserve Pulumi identities and lifecycle options. |
| Central safeguards | Required checks, separate central review for protected code, merge controls and audited, narrowly restricted emergency bypass. |

Repository protection and any required GitHub App permissions must be configured before delegation is enabled.

### Optional formal consensus

Reuse [MCP Voting](https://voting.modelcontextprotocol.io/) only for changes explicitly requiring formal consensus. Ordinary membership and resource management continue independently.

```ts
requireConsensus({
  electorate: CORE_MAINTAINERS,
  threshold: 'absolute-majority',
  confidentiality: 'confidential-ballot',
  duration: '7d',
});
```

Example only; the actual electorate, threshold, duration, mechanism, confidentiality and veto rules follow applicable governance. Consensus is not necessarily unanimity, and sealed results alone do not guarantee anonymous ballots.

Create or reuse a poll bound to the repository, PR, immutable change digest and policy. Post the link and leave the required check pending. Authenticated notifications plus periodic reconciliation retrieve the outcome without keeping a CI runner alive.

Verify structured evidence (electorate, mechanism, affirmative count, threshold, closure, veto and supersession), not a displayed winner or submitted URL. Distinguish turnout quorum, plurality and absolute majority; preserve ballot confidentiality. Material changes invalidate evidence; reject stale, unrelated, rejected, incomplete or superseded results. If Voting is unavailable, only consensus-required changes remain pending. Votes never provision privileges directly.

## 7. Implementation plan

Deliver each stage independently, retaining existing access and approval rules until the authorisation check is ready. Steps 1–6 are sufficient for self-service; step 7 is optional.

| Step | Deliverable | Depends on |
| --- | --- | --- |
| 1 | [Credential-free previews](#1-credential-free-previews) · #292 | — |
| 2 | [Declarative users and roles](#2-declarative-users-and-roles) · #291 | 1 |
| 3 | [Declarative resources](#3-declarative-resources) | 2 |
| 4 | [Effective access](#4-effective-access) | 2, 3 |
| 5 | [Ownership and policies](#5-ownership-and-policies) | 4 |
| 6 | [Secure self-service](#6-secure-self-service) | 5 |
| 7 | [Optional consensus integration](#7-optional-consensus-integration) | 5, 6 |

### 1. Credential-free previews

Existing PR: [#292](https://github.com/modelcontextprotocol/access/pull/292).

- Run the actual Pulumi program with SDK mocks and synthetic provider configuration for both base and proposed merge revisions, in network-disabled containers.
- Compare deterministic resource identifiers, inputs, explicit dependencies and supported lifecycle options. Publish bounded advisory results through a separate default-branch workflow that never executes PR code; treat artifacts as untrusted and bind them to the revisions.
- **Done when:** all managed integrations are represented, addition/removal/modification tests pass, repeated runs are deterministic, fork PR comments are verified after rollout, and existing live preview/deploy remain unchanged.

### 2. Declarative users and roles

Existing PR: [#291](https://github.com/modelcontextprotocol/access/pull/291), revise to YAML.

- Discover files automatically with TypeScript runtime schemas (Zod) and inferred types; retain compatible `MEMBERS` and `ROLES` interfaces.
- Bound parser inputs; reject duplicate keys, aliases, custom tags, unknown fields, unexpected files and unsafe paths/symlinks. Validate unique normalized identities, generated Workspace addresses, references, provider identifiers, cycles and multiple GitHub parents; preserve intentionally separate accounts.
- **Done when:** original and migrated identities, provisioning fields, role definitions, direct membership and inheritance match semantically; mock preview has no unintended changes; invalid inputs have regression tests. Coordinate roster changes such as [#252](https://github.com/modelcontextprotocol/access/pull/252).

### 3. Declarative resources

- Migrate GitHub repository settings and grants to separate files; keep provider defaults and security requirements in TypeScript.
- Distinguish new managed resources, access-only management and explicit adoption, rename/transfer and archival/deletion. Validate names, references and permission levels.
- **Done when:** existing settings/grants are preserved, new repositories can be defined through validated YAML, and semantic/mock comparison plus lifecycle review confirm no unintended replacement or archival.

### 4. Effective access

- Calculate deterministic base-versus-proposed managed permissions and identity changes, including transitive memberships and overlapping grants.
- **Done when:** machine-readable and human-readable diffs explain gains/losses and their sources; tests cover provider-specific inheritance, overlapping grants and identity remapping; policy evaluation sees indirect escalation and unmanaged/unknown access.

### 5. Ownership and policies

- Introduce the shared ownership schema and typed approval requirements, including automatic authorisation for explicitly permitted changes. Resolve authority from the trusted base.
- **Done when:** ownership remains separate from access; eligible approvers and requirements are computed per operation; tests cover owner-bearing roles, inheritance, overlapping requirements and escalation. Existing approval rules remain in force.

### 6. Secure self-service

- Enable the trusted required check and repository protections. Start with verified onboarding, ordinary membership, compliant experimental repositories and permitted grants/settings.
- **Done when:** routine changes can proceed without central intervention or Voting; unauthorised changes cannot pass; regression tests cover identity substitution, self-appointment, nested grants, duplicate accounts, stale reviews, concurrent PRs and lifecycle/security bypass. Final candidates are revalidated and production credentials remain protected.

### 7. Optional consensus integration

- Coordinate authenticated poll creation, notifications, reconciliation and evidence verification with [modelcontextprotocol/voting](https://github.com/modelcontextprotocol/voting).
- **Done when:** a policy can create a single poll and await a verified decision asynchronously; tests cover replay, changed PRs, missed events, threshold failures and vetoes. Routine self-service remains independent of Voting.

## Out of scope

A new configuration database, custom policy language, voting platform or frontend; roster synchronisation; changes to live preview and deployment as part of the credential-free preview refactor.

Success means ordinary changes are managed by the people responsible for them, without weakening infrastructure security or governance.
