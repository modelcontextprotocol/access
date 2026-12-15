# Self-service access and infrastructure management

Let maintainers, working group leads and other authorised contributors **create and manage the infrastructure they are responsible for** through GitHub PRs, without waiting for a central administrator for every change. This includes membership, new experimental and extension repositories, GitHub Pages, package publishing access, and ongoing resource management.

**TOML describes desired state. Protected TypeScript decides what is allowed. Pulumi applies authorised changes where supported; registry changes that require manual execution follow an approved runbook.** Formal voting is optional and only used where governance requires consensus.

The aim is self-service across the resource lifecycle: request → create → delegate ownership → manage → retire, with approvals appropriate to the operation and its risk.

Proposal for discussion; no changes to existing access or governance are made by this document. MCP's [governance](https://modelcontextprotocol.io/community/governance), [contributor ladder](https://modelcontextprotocol.io/community/contributor-ladder) and SEPs take precedence where they differ.

## 1. Target architecture

![Target architecture: users, roles, resources and owners in TOML; protected TypeScript and Pulumi manage infrastructure.](target-architecture.svg)

| Concept  | Purpose                                                               |
| -------- | --------------------------------------------------------------------- |
| User     | Verified identity across providers                                    |
| Role     | Direct user membership and provider-specific configuration            |
| Resource | Infrastructure settings and access grants                             |
| Owner    | Existing user or role eligible to approve changes                     |
| Policy   | Protected rules defining allowed operations and approval requirements |

Ownership does not itself grant membership or infrastructure permissions.

## 2. Repository structure

Most contributors only need to edit files under `config/`.

```text
access/
├── config/                          # Declarative TOML
│   ├── users/
│   │   └── example-user.toml
│   ├── roles/
│   │   ├── infrastructure-wg/
│   │   │   ├── role.toml
│   │   │   ├── members.toml
│   │   │   └── owners.toml
│   │   ├── working-groups/           # Declares GitHub child teams
│   │   ├── infrastructure-wg-leads/
│   │   └── …
│   └── resources/
│       ├── github/repositories/
│       │   └── experimental-ext-example/
│       │       ├── resource.toml
│       │       ├── access.toml
│       │       └── owners.toml
│       ├── discord/channels/
│       ├── google/groups/
│       ├── cloudflare/applications/
│       ├── npm/packages/
│       └── pypi/projects/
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

Illustrative target structure; start with GitHub repository creation and management, then add Pages and other provider resources incrementally. Package registry declarations use the same configuration pattern even where execution is manual.

## 3. Configuration by example

### Users

One stable identifier per user; provider identities can change without renaming the file.

`config/users/example-user.toml`

```toml
github = "example-user" # GitHub login; may change
githubUserId = 12345678 # Stable GitHub identity for verification
discord = "123456789012345678" # Discord user ID, kept as a string
firstName = "Example" # Profile information for Workspace provisioning
lastName = "User"
```

### Roles and membership

Keep provider-specific role definitions. Declare GitHub child teams only in the parent role.

`config/roles/infrastructure-wg/role.toml`

```toml
description = "Infrastructure Working Group"

[github]
team = "infrastructure-wg" # GitHub team slug

[discord]
role = "infrastructure working group (synced)" # Discord role name
```

`config/roles/infrastructure-wg/members.toml`

```toml
# Direct members, referenced by their stable user file IDs.
members = ["example-user"]
```

Membership is just a `members` array of user IDs. Define GitHub team nesting in the parent:

`config/roles/working-groups/role.toml`

```toml
description = "MCP Working Groups"
provisionUser = true # Eligible members may opt into a Workspace account.

[github]
team = "working-groups"
# These teams inherit the parent team's GitHub repository permissions.
children = [
  "infrastructure-wg",
  "transport-wg",
  "registry-wg",
]
```

Illustrative subset of the existing hierarchy. The loader converts `github.children` into the existing internal `github.parent` relationship used by Pulumi and Workspace eligibility. There is no second source of truth. Reject missing references, multiple parents and cycles.

GitHub child teams inherit their parent's repository permissions. Parent-side configuration makes that grant visible to the authority responsible for the parent; it does not change GitHub's permission semantics. Adding, removing or moving a child can affect its entire subtree. Require central approval of hierarchy changes and evaluate their effective access against the trusted base, so child owners cannot attach themselves to a privileged parent. Retain `discordImplies` for existing Discord-specific implications; no generic nested-role or platform-filter schema.

Preserve existing provider semantics, including Workspace provisioning eligibility through GitHub parent teams and direct-only grants. Discord implications must not grant GitHub access.

### Resources: create, own and manage

A facilitator or maintainer can propose a new experimental repository, its initial permissions and its owners in one PR. The same files are used for later changes. Example target schema:

`config/resources/github/repositories/experimental-ext-example/resource.toml`

```toml
description = "Experimental MCP extension"
topics = ["mcp"] # Repository discovery tag

# Proposed GitHub Pages support; requires a Pulumi implementation.
[pages]
branch = "main"
path = "/docs" # Publish this directory from the selected branch.
```

Each resource type exposes a small, typed allowlist of the settings supported by our Pulumi implementation, not the entire provider API. Reuse the existing `RepositorySettings` interface and adapter in [src/config/repoAccess.ts](../../../src/config/repoAccess.ts) and [src/github.ts](../../../src/github.ts).

| TOML           | Existing Pulumi mapping                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Directory name | `github.Repository.name` and existing logical resource names                                     |
| `description`  | `description` (required)                                                                         |
| `visibility`   | `visibility` (defaults to public; policy restricts changes)                                      |
| `homepage`     | `homepageUrl`                                                                                    |
| `topics`       | `topics`                                                                                         |
| `template`     | `template.repository` (creation only; organisation fixed)                                        |
| `access.toml`  | `github.RepositoryCollaborators` (resolve role IDs to team IDs and user IDs to GitHub usernames) |
| `owners.toml`  | Access authorisation only; not a Pulumi provider argument                                        |

`pages` above is a proposed addition: add explicit Pulumi support, a typed schema and policy before exposing it. It can be set at creation or later, subject to source availability; omission must not silently disable an existing site.

Keep `REPOSITORY_DEFAULTS`, organisation security settings, provider credentials and lifecycle options in protected TypeScript. Do not allow arbitrary provider arguments, generic overrides or raw Pulumi options in TOML. Reject unknown fields. Apply the same allowlist-and-adapter pattern to each other resource type as it is implemented.

A repository with `resource.toml` is managed; one with only access configuration is access-only. Adoption, removal and retirement still require explicit lifecycle handling; adding or removing a file alone must not silently adopt or archive infrastructure.

`config/resources/github/repositories/experimental-ext-example/access.toml`

```toml
# Role IDs mapped to GitHub repository permission levels.
[roles]
infrastructure-wg = "maintain" # Maintain without admin access.
moderators = "maintain"
members = "triage" # Manage issues and PRs without write access.
```

`config/resources/github/repositories/experimental-ext-example/owners.toml`

```toml
# Existing role whose members may approve resource changes under policy.
roles = ["infrastructure-wg-leads"]
```

The creation policy validates the namespace (e.g. `experimental-ext-*`), required settings, initial grants and eligible owners using existing authority in the trusted base. A new resource cannot authorise its own creation through its proposed owners. Once created, its approved owners can request subsequent settings, Pages and access changes within policy.

Keep security defaults, naming rules and lifecycle protections in TypeScript. Preserve existing direct-user grants where necessary. Repository ownership in Access is not equivalent to GitHub admin permission.

### Package registry access

Use the same pattern for package resources. For example, a maintainer requests publishing access or configures trusted publishing for an experimental package:

`config/resources/npm/packages/experimental-ext-example/access.toml`

```toml
[roles]
infrastructure-wg = "publish" # Resolve members to verified npm identities.

# Bind publishing to an approved GitHub Actions workflow.
[trustedPublisher]
repository = "modelcontextprotocol/experimental-ext-example"
workflow = ".github/workflows/release.yml"
```

The package directory identifies the package within the configured registry namespace. Resolve verified registry identities from roles and enforce centrally maintained baseline maintainers and trusted-publishing policy. Changing a publisher repository or workflow is a sensitive operation, not a routine grant.

npm and PyPI already have declared publishing access in `src/config/packageAccess.ts`. The current implementation documents interactive npm 2FA for mutations and no PyPI management API. For these providers, self-service means a reviewed, authorised request and declarative desired state, followed by manual execution by an authorised registry administrator and verification/drift reporting where supported. A merged PR alone must not claim that registry access was applied. Preserve unverified roster caveats and do not treat unknown access as absent.

### Owners

The same ownership format applies to a role or a resource. List existing user IDs under `users` and/or existing role IDs under `roles`; omit unused keys. The example lead role is illustrative and must exist before it can be assigned.

`config/roles/infrastructure-wg/owners.toml`

```toml
# Eligible approvers for this role's membership changes, subject to policy.
roles = ["infrastructure-wg-leads"]
```

An existing lead may approve changes to an owned role or resource if policy allows it. Owners are resolved from the trusted base, using direct role membership by default. Empty or missing ownership means central administration only.

## 4. Delegation and policies

![Ownership defines eligible approvers; policies define permitted operations; the authorisation engine evaluates both.](ownership-and-policies.svg)

| What changes?                                  | Who can manage it?                                                |
| ---------------------------------------------- | ----------------------------------------------------------------- |
| User identities                                | Verified onboarding / identity admins                             |
| Role definitions                               | Central maintainers                                               |
| Ordinary role membership                       | Role owners, within policy                                        |
| New `experimental-ext-*` repositories          | Eligible facilitators or maintainers under creation policy        |
| New `ext-*` repositories                       | Core Maintainers (SEP-2133)                                       |
| Existing resources and Pages                   | Resource owners, within policy                                    |
| Package publishing access / trusted publishers | Package owners and designated publishing approvers, within policy |
| Ownership and administrative authority         | Central maintainers                                               |
| Schemas, policies, workflows, defaults         | Protected TypeScript / central review                             |

Policies should maximise delegation where it is safe, without allowing contributors to change their own guardrails.

Illustrative TypeScript policy primitives:

```ts
// Ordinary membership
minApprovals(1, roleOwners(roleId));

// Repository creation in an allowed namespace
// Illustrative: resolve authority from the trusted base
minApprovals(1, authorisedFacilitators);

// Higher-risk changes
allOf(minApprovals(2, CORE_MAINTAINERS), minApprovals(1, LEAD_MAINTAINERS));
```

**Proposed approval requirements** (for review, not new governance rules):

| Operation                                            | Requirement                                                                   |
| ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| Explicitly permitted low-risk changes                | Automatic authorisation                                                       |
| Ordinary membership                                  | One eligible role owner                                                       |
| Compliant experimental repository creation           | Eligible facilitator approval; validated namespace, initial grants and owners |
| Other repository creation / official designation     | Applicable project and governance policy                                      |
| Routine resource access/settings                     | Resource owner, within limits                                                 |
| GitHub Pages creation or update                      | Resource owner, within approved publishing constraints                        |
| Package publishing access                            | Package owner plus designated publishing approval where required              |
| Trusted publisher or release workflow changes        | Elevated approval; verify repository/workflow binding                         |
| Resource retirement, transfer or destructive changes | Explicit central approval; no implicit destruction                            |
| Privileged identity or repository admin grant        | Two Core Maintainers                                                          |
| Team hierarchy or ownership changes                  | Central approval; evaluate affected descendants and administrative authority  |
| Organisation-wide security changes                   | Core and Lead approval                                                        |
| Formal governance decisions                          | Applicable consensus policy                                                   |

Support role-specific minimum approvals, combined requirements, and majority, supermajority or unanimity when applicable. Define the electorate, denominator and whether one person can satisfy multiple requirements. Mandatory security defaults apply regardless of approver; unknown operations fail closed.

## 5. What a contributor sees

A PR creating the experimental repository above shows the desired infrastructure, initial grants and required approvals together.

**Infrastructure preview**

```diff
+ GitHub repository: experimental-ext-example
+ GitHub Pages: main:/docs
+ GitHub repository grant: infrastructure-wg (maintain)
```

**Effective access and approval**

```text
+ Infrastructure WG: maintain repository
+ Infrastructure WG leads: eligible resource owners
Required: eligible facilitator approval
Checks: namespace, settings, initial grants, owners
Authorisation: PASS (after required approval)
Voting: not required
```

A later PR can change settings, add a team grant or enable Pages using the same workflow, with approval from existing resource owners within policy. A membership change also shows any indirect permission gains; higher-risk grants cannot bypass approval merely because they originate in a membership edit.

Calculate effective managed access for GitHub (teams, repos, organisation roles), Discord (roles and channels), Workspace (groups, provisioning and SSO), Cloudflare (app access), and declared npm/PyPI publishing grants. Explain inheritance paths, overlapping grants and identity remapping. Mark unmanaged or unknown access explicitly.

The mock preview is advisory: it compares desired resources, not live state or replacement risk. It is not an authorisation check or a complete live permissions audit.

## 6. Authorisation and deployment

![Self-service request, policy evaluation, GitHub approvals or formal consensus, trusted verification and deployment.](authorization-workflow.svg)

Use a trusted required GitHub check. Evaluate the proposed change against protected base configuration and code, including effective access and administrative authority. Apply automated changes only from protected main. For manual-only providers, track execution and verification separately from authorisation.

| Guardrail                     | Enforcement                                                                                                                                                               |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| No privilege escalation       | Evaluate indirect access and changes to owner-bearing roles; no self-approval or newly appointed owners approving their own change.                                       |
| Trusted identity              | Verified numeric GitHub IDs mapped to stable people; multiple accounts cannot supply multiple approvals.                                                                  |
| Valid approval evidence       | Reject withdrawn, conflicting or stale reviews; bind evidence to the candidate or verified semantic change. Revalidate the final merge candidate and changes to the base. |
| Protected execution           | Untrusted PR code never receives production credentials or state. Policies, schemas, dependencies and workflows cannot be replaced by the PR they authorise.              |
| Safe infrastructure lifecycle | Never implicitly adopt, rename, transfer, archive or delete resources; preserve Pulumi identities and lifecycle options.                                                  |
| Creation authority            | Evaluate the requester, approvers, namespace, initial ownership and grants against trusted base policy.                                                                   |
| Publishing boundaries         | Validate Pages sources, visibility, domains and trusted publisher bindings; protect release and deployment permissions.                                                   |
| Central safeguards            | Required checks, separate central review for protected code, merge controls and audited, narrowly restricted emergency bypass.                                            |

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

Ship small, independently reviewable PRs. Preserve existing access and approval requirements through the migrations; enable delegation only after the trusted enforcement gate is ready.

| Step | Deliverable                                                         | Depends on              | Status                                                                                                                                                          |
| ---- | ------------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | [Credential-free previews](#1-credential-free-previews)             | —                       | [#292](https://github.com/modelcontextprotocol/access/pull/292) · merged                                                                                        |
| 2    | [Users and roles in TOML](#2-users-and-roles-in-toml)               | 1 for migration preview | [#297](https://github.com/modelcontextprotocol/access/pull/297) · foundation; [#291](https://github.com/modelcontextprotocol/access/pull/291) · draft migration |
| 3    | [GitHub repositories in TOML](#3-github-repositories-in-toml)       | 2                       | Planned                                                                                                                                                         |
| 4    | [Effective access](#4-effective-access)                             | 2, 3                    | Planned                                                                                                                                                         |
| 5    | [Ownership and policies](#5-ownership-and-policies)                 | 4                       | Planned                                                                                                                                                         |
| 6    | [Secure self-service](#6-secure-self-service)                       | 5                       | Planned                                                                                                                                                         |
| 7    | [Additional resource types](#7-additional-resource-types)           | 6 for delegated rollout | Planned                                                                                                                                                         |
| 8    | [Optional consensus integration](#8-optional-consensus-integration) | 6                       | Optional                                                                                                                                                        |

**First usable release: step 6.** Authorised contributors can create compliant experimental repositories, assign initial ownership and access, manage existing repositories and role membership. Pages, package publishing requests and other provider resources follow as individually scoped extensions. Consensus is not a dependency for any routine self-service operation.

### 1. Credential-free previews

Finish [#292](https://github.com/modelcontextprotocol/access/pull/292).

- Compare deterministic desired-resource graphs from the actual Pulumi program with SDK mocks for base and proposed merge, using synthetic configuration and network-disabled graph execution without production credentials or state.
- Publish bounded, revision-bound advisory results through the separate default-branch publisher, without executing PR code there.
- **Done when:** final CI passes, additions/removals/changes are tested, repeated runs are deterministic, and fork/stale-comment behaviour is verified after merge. Existing live preview and deployment stay unchanged. This is not an authorisation gate.

### 2. Users and roles in TOML

Split the work into three independently reviewable changes: [#297](https://github.com/modelcontextprotocol/access/pull/297) introduces standard TOML parsing and strict Zod schemas; migrate role definitions and parent-side hierarchy next, then migrate identities and memberships together. [#291](https://github.com/modelcontextprotocol/access/pull/291) remains the draft migration until the foundation lands.

- One user file per stable ID; one role directory with `role.toml` and a `members` array of user IDs in `members.toml`. Discover files automatically; use Zod runtime schemas and inferred types.
- Migrate GitHub hierarchy to parent-side `github.children`, deriving the existing internal parent relation. Keep Discord implications, Workspace provisioning and all existing provider semantics. Preserve `MEMBERS` and `ROLES` interfaces and intentionally separate accounts.
- Reject invalid references, duplicate identities and memberships, multiple parents, cycles, unknown fields, duplicate TOML keys, unsafe keys, non-JSON data types (dates, times, non-finite numbers and unsafe integers), unsafe paths/symlinks and unexpected files; bound parser inputs.
- **Done when:** all identities, role definitions, direct memberships and effective inheritance match the original; no unintended resource changes in the mock preview; regression tests pass. Coordinate roster changes with #252.

### 3. GitHub repositories in TOML

- Move existing repository settings and grants into `resource.toml` and `access.toml`. Reuse the existing typed Pulumi adapter and allowlisted settings, not arbitrary provider arguments.
- Preserve names, permissions, defaults and lifecycle behaviour. Distinguish managed and access-only repositories, and require explicit adoption, rename, transfer or retirement operations.
- **Done when:** existing repositories and grants are unchanged, a new compliant experimental repository can be declared and provisioned through the existing centrally approved workflow, and mock/semantic comparisons plus lifecycle review confirm no unintended replacements or archival. No new delegated authority yet.

### 4. Effective access

- Compute deterministic base-versus-candidate effective managed access, including identity remapping, GitHub descendants, provider-specific inheritance, direct-only grants and overlapping permissions.
- **Done when:** machine-readable and human-readable diffs explain gains/losses and sources; tests cover inheritance, identity changes and indirect escalation. Unknown or unmanaged access is explicit. This must be available to trusted policy evaluation, separately from the advisory mock preview.

### 5. Ownership and policies

- Add the same `owners.toml` schema to roles and resources. Resolve existing owners and creation authority against trusted base state; distinguish ownership from provider permissions.
- Implement protected typed policies for creation, initial grants and ownership, subsequent membership/settings/access changes, hierarchy, privileged operations and retirement. Default deny unknown operations; allow explicitly safe automatic approvals.
- **Done when:** policies return eligible approvers and thresholds per operation, with tests for owner-bearing roles, proposed owners, hierarchy changes and escalation. Existing approval rules remain in force.

### 6. Secure self-service

- Implement the trusted required GitHub check, review evidence validation and final merge-candidate revalidation. Configure required checks, central protection of code/policies and deployment from protected main.
- Pilot membership and experimental repository creation, including approved initial grants and ownership, then enable permitted ongoing repository management. Keep privileged and destructive changes behind elevated/central approval.
- **Done when:** the complete request → approval → merge → deployment flow works without routine central intervention or Voting. Test self-approval, self-appointment, hierarchy escalation, duplicate accounts, stale reviews, concurrent PRs and lifecycle bypass. Production credentials never reach untrusted execution.

### 7. Additional resource types

Add each capability as a separate PR using the same typed schema, policy and effective-access pattern:

| Capability                       | Deliverable                                                                                                                                                          |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub Pages                     | Implement protected Pulumi support first; expose supported source/settings only, with publishing safeguards.                                                         |
| npm / PyPI                       | Migrate declared publishing access, preserve baseline maintainers, validate trusted publisher bindings and track manual execution and drift verification separately. |
| Discord / Workspace / Cloudflare | Expose selected existing managed resources and settings, one provider at a time; preserve existing security defaults and direct-only access semantics.               |

- **Done when (per capability):** existing state is preserved, supported creation and management operations have tests and policy coverage, and the trusted check authorises only explicitly supported changes. Manual-only operations never report provisioning success on merge alone.

### 8. Optional consensus integration

- Coordinate authenticated poll creation, asynchronous outcome reconciliation and evidence verification with [modelcontextprotocol/voting](https://github.com/modelcontextprotocol/voting).
- **Done when:** policy can create or reuse a poll tied to an immutable change and verify the outcome; tests cover replay, changed PRs, missed events, thresholds and vetoes. Routine operations continue when Voting is unavailable.

## Out of scope

A new configuration database, custom policy language, voting platform or frontend; roster synchronisation; changes to live preview and deployment as part of the credential-free preview refactor.

Success means authorised contributors can create, own and manage resources throughout their lifecycle, with no unnecessary central bottleneck and without weakening infrastructure security or governance.
