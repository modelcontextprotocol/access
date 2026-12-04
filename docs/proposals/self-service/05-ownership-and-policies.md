# 5. Ownership and approval policies

[Roadmap](README.md) · Depends on [4](04-effective-access.md)

## Example: who can approve a change?

`config/roles/infrastructure-wg/owners.yaml`:

```yaml
users:
  - example-user
roles:
  - infrastructure-wg-leads
```

For an ordinary membership change, a protected policy could require one eligible owner approval:

```ts
minApprovals(1, roleOwners(roleId));
```

## Ownership

Introduce administrative ownership without granting provider admin privileges. Use the same two-field schema for resources. Owners are resolved against the trusted base, using direct membership by default. Missing/empty ownership means central administration only. Ownership changes remain centrally approved, as do changes that expand administrative authority through an owner-bearing role.

## Policies

Keep approval logic in protected TypeScript, not YAML. For higher-risk changes, the illustrative API can combine approval requirements:

```ts
allOf(
  minApprovals(2, CORE_MAINTAINERS),
  minApprovals(1, LEAD_MAINTAINERS),
);
```

Support automatic authorization for explicitly allowed low-risk operations; minimum approvals, role-specific approvers, combined requirements, majority/supermajority/unanimity and optional formal consensus. Define electorates, denominators and whether the same person can satisfy multiple requirements.

Example thresholds for discussion:

| Operation | Proposed requirement |
| --- | --- |
| Ordinary membership | One role owner |
| Experimental repository creation | Authorized facilitator |
| Routine resource access/settings | Resource owner, within limits |
| Privileged identity / repository admin grant | Two Core Maintainers |
| Inheritance / ownership | Central approval |
| Organization-wide security | Core and Lead approval |
| Formal consensus | Applicable governance policy |

Evaluate effective access and administrative authority, not just changed paths. Enforce mandatory defaults before any delegated or central approval; unknown operations fail closed. Ordinary membership never needs MCP Voting.

## How they work together

![Ownership and policies feed the trusted authorisation engine](ownership-and-policies.svg)

## Done when

- [ ] Ownership is separate from membership and provider permissions.
- [ ] Typed policies calculate eligible approvers and requirements per operation.
- [ ] Tests cover owner-bearing roles, inheritance, overlapping requirements and escalation.
- [ ] Existing approval rules remain in force until [6](06-secure-self-service.md).
