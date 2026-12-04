# 7. Optional automated consensus

[Roadmap](README.md) · Depends on [5](05-ownership-and-policies.md) and [6](06-secure-self-service.md)

## Example: a change requiring formal consensus

```ts
requireConsensus({
  electorate: CORE_MAINTAINERS,
  threshold: 'absolute-majority',
  confidentiality: 'confidential-ballot',
  duration: '7d',
});
```

Illustrative only: the actual mechanism, duration, electorate, confidentiality and veto rules follow applicable governance policy. Consensus does not necessarily mean unanimity. Sealed results do not by themselves guarantee anonymous ballots.

## Approach

Reuse [MCP Voting](https://voting.modelcontextprotocol.io/) for decisions that explicitly require formal consensus. Ordinary membership and resource management use GitHub approvals and must not depend on Voting.

```mermaid
sequenceDiagram
    participant A as Access
    participant V as Voting
    participant G as GitHub
    A->>V: Create or find poll (change digest)
    A->>G: Post link; check pending
    Note over V: Voting period
    V-->>A: Outcome notification
    A->>V: Retrieve and verify decision
    A->>G: Update authorization check
```

Create polls idempotently, scoped to repository, PR, immutable change digest and policy. Use authenticated notifications and periodic reconciliation; do not occupy a CI runner waiting for votes.

Verify authenticated structured evidence including electorate, mechanism, affirmative count, threshold, closure, veto and supersession. A displayed winner or contributor-provided URL is insufficient. Distinguish turnout quorum, plurality and absolute majority; preserve ballot confidentiality and avoid transferring individual votes.

Revalidate before merge; material changes invalidate the relevant evidence. Reject stale, unrelated, incomplete, rejected, vetoed or superseded decisions. If Voting is unavailable, only consensus-required changes remain pending.

## Done when

- [ ] Policies can initiate a single poll and asynchronously await a verified outcome.
- [ ] Tests cover replay, changed PRs, missed events, threshold failures and vetoes.
- [ ] Routine self-service works with Voting unavailable.
- [ ] Git remains the source of truth; votes do not directly provision privileges.

Coordinate the service API and any voting changes with [modelcontextprotocol/voting](https://github.com/modelcontextprotocol/voting). Roster synchronization is out of scope.
