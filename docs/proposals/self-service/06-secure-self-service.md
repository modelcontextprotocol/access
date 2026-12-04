# 6. Secure delegated self-service

[Roadmap](README.md) · Depends on [5](05-ownership-and-policies.md)

## Example: a WG lead approves a membership PR

```text
Change: add example-user to infrastructure-wg
Policy: one existing role owner
Effective access: ordinary WG permissions
Review: approved by eligible WG lead
Authorization: PASS (no vote required)
```

A PR that also appoints its author as owner or grants repository admin access cannot pass under that ordinary-membership policy.

## Approach

Enforce policies with a trusted required GitHub check before permitting delegated changes.

```mermaid
flowchart TD
    A[PR data] --> B[Trusted validation and access diff]
    C[Protected base: owners and policies] --> B
    B --> D[Required approvals]
    E[Verified GitHub reviews] --> F[Verify all requirements]
    D --> F
    F --> G[Revalidate final merge candidate]
    G --> H[Protected main and Pulumi]
```

Start with verified identity onboarding, membership changes, compliant experimental repositories, role grants and permitted resource settings.

Evaluate authority using protected base code, schemas and dependencies; never execute contributed code with credentials. Use verified numeric GitHub IDs linked to stable people, so multiple accounts cannot count as multiple approvals. Prevent self-approval, approval by newly appointed owners and conflicting/withdrawn approvals from satisfying requirements. Bind evidence to the candidate or verified semantic change and revalidate when the base changes.

Protect policies, workflows and deployment code with separate central review, required checks and appropriate repository/merge controls. Do not let a PR change its own verifier. Audit narrowly restricted emergency bypass. Production deployment uses only protected main.

## Done when

- [ ] Authorized routine changes can proceed without central intervention or Voting.
- [ ] Explicitly permitted low-risk operations can be automatically authorized.
- [ ] Unauthorized changes cannot pass the required check.
- [ ] Tests cover identity substitution, self-appointment, nested grants, duplicate accounts, stale reviews, concurrent PRs and lifecycle/security bypass.
- [ ] Final merge candidates are revalidated and production credentials never reach untrusted execution.

Repository protection and any required GitHub App permissions need maintainer configuration before enabling delegation.
