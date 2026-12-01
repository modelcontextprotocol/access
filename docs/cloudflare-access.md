# Security room sign-in

[securityroom.modelcontextprotocol.io](https://securityroom.modelcontextprotocol.io) is behind Cloudflare Access, which signs people in with GitHub. [`accessPolicies.ts`](../src/config/accessPolicies.ts) lists the roles that may sign in. Only that policy is managed here. The application's domain, identity providers and session settings are set in Cloudflare.

## Give someone access

Add `ROLE_IDS.SECURITY_TEAM` to their `memberOf` in [`users.ts`](../src/config/users.ts). That role grants no repository access.

To let in another team, add its role to the policy in `accessPolicies.ts`.

Cloudflare only counts direct members of a team. Someone in `python-sdk` doesn't match a rule for its parent, `sdk-maintainers`. That's why the security leads of the SDKs are added to `security-team` directly.

If Cloudflare turned someone away before they had access, they need to revoke **Cloudflare Access** in their GitHub settings (**Applications**, then **Authorized OAuth Apps**) and sign in again. Until then, Cloudflare uses the team list from their earlier sign-in.

## One-time setup

1. In the **MCP Domain Account** on Cloudflare, create a token with only **Account > Access: Apps and Policies > Edit**. Name it for this purpose, such as `mcp-access: Access policy role management`, and don't use it for anything else.
2. Save it as `CLOUDFLARE_ROLE_MANAGEMENT_TOKEN` in the `production` environment. The deploy stops if it's missing, because Pulumi would otherwise delete the policies.
3. The account ID and identity provider ID aren't secret. They're in [`Pulumi.prod.yaml`](../Pulumi.prod.yaml).

Adopting a policy that already exists takes two deploys:

1. Deploy with `cloudflare:importExistingPolicies: "true"` in `Pulumi.prod.yaml`. This imports the policy as it is, using its `cloudflarePolicyId`.
2. Set the value back to `"false"` in a second pull request. That deploy applies the rules in the config. Leave it off afterwards.
