# GitHub sign-in for Google Workspace

`@modelcontextprotocol.io` accounts are moving to GitHub sign-in, with Cloudflare Access as the SAML identity provider. New accounts should use it from the start. Accounts that haven't moved yet still use a password.

## Enable someone

In a reviewed pull request, change their entry in [`users.ts`](../src/config/users.ts):

1. Confirm their numeric GitHub ID with them and set `githubUserId`. CI checks that it matches their login.
2. Add `ROLE_IDS.WORKSPACE_SSO` to their `memberOf`. They also need a role that gives them a Workspace account.

The deploy moves their account into the `/Model Context Protocol/GitHub SSO` organizational unit, including accounts marked `existingGWSUser`. If an admin moves it out by hand, the next deploy moves it back. A refresh does too. Removing the role returns the account to the unit it came from.

> [!CAUTION]
> Keep Workspace admin accounts out of this unit.

## Configure Google

Use a modern SAML profile and keep legacy SSO off.

1. Create the profile with the Cloudflare Access SSO URL, entity ID and signing certificate.
2. Set `cloudflare:googleSamlEntityId` and `cloudflare:googleSamlAcsUrl` together, with the values from that profile. If neither is set, the application uses placeholders that can't sign anyone in.
3. Have a Workspace admin assign the profile to the GitHub SSO unit. To roll back, remove the assignment.
4. Check that post-SSO verification applies to the unit, 2-Step Verification is enforced, and every user is enrolled.

The Cloudflare token that edits Access applications can change which Workspace identity Cloudflare signs, so treat it as sensitive.

## Remove someone

1. Suspend the Workspace account, reset its sign-in cookies, and revoke OAuth grants and app passwords where they apply.
2. Revoke their Cloudflare Access sessions.
3. Remove the Workspace SSO role in `users.ts` and deploy.

The Access application and policy sessions last one hour. Cloudflare can reuse stored GitHub membership until the global session ends, so check that setting. Google manages its own sessions.
