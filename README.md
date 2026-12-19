# MCP access

This repository decides who has access to what in the MCP project: GitHub, Google Workspace, Discord and Cloudflare. TOML files define user identities, roles, GitHub repositories, Discord channels and their access grants. Other access is described in TypeScript. Each change goes through pull request review and [Pulumi](https://www.pulumi.com/) applies it when it merges to `main`.

- [Where things are](#where-things-are)
- [Make a change](#make-a-change)
- [Common tasks](#common-tasks)
- [How GitHub access works](#how-github-access-works)
- [Discord](#discord)
- [Security room sign-in](#security-room-sign-in)
- [GitHub sign-in for Google Workspace](#github-sign-in-for-google-workspace)
- [Package publishing](#package-publishing)
- [Deployment, secrets and keys](#deployment-secrets-and-keys)

## Where things are

| To change                            | Edit                                                            |
| ------------------------------------ | --------------------------------------------------------------- |
| Who is in which group                | [`config/roles/`](config/roles/)                                |
| Which groups exist                   | [`config/roles/`](config/roles/)                                |
| Repository settings and access       | [Repository directories](config/resources/github/repositories/) |
| Organization-wide GitHub roles       | [`src/config/orgRoles.ts`](src/config/orgRoles.ts)              |
| GitHub organization settings         | [`src/config/orgSettings.ts`](src/config/orgSettings.ts)        |
| Discord channels                     | [Channel directories](config/resources/discord/channels/)       |
| Who can sign in to the security room | [`src/config/accessPolicies.ts`](src/config/accessPolicies.ts)  |
| Who publishes to npm and PyPI        | [`src/config/packageAccess.ts`](src/config/packageAccess.ts)    |

npm and PyPI are the exception to automatic deploys. Their expected access is recorded here, but a person applies it. See [Package publishing](#package-publishing).

## Make a change

1. Edit the config and run `npm run check`.
2. Open a pull request. A core maintainer has to approve it.
3. Merge it. The [Deploy workflow](.github/workflows/deploy.yml) applies it, usually within 10 to 20 minutes.

Manual changes to anything managed here are usually undone by the next deploy. That includes people added to a team in GitHub's UI. The deploy removes anyone from a team that [`config/roles/`](config/roles/) doesn't put them in, up to 20 at a time. A team that lacks someone declared there is skipped with a warning. To list who would be removed, run `npm run sync-team-members`.

## Common tasks

### Add someone to a group

Add the person's stable ID to `config/roles/<role>/members.toml`. For a new person, first create `config/users/their-username.toml`:

```toml
github = "their-username"
discord = "123456789012345678"
```

Then append `"their-username"` to the role's `members` array. Keep the filename stable even when a provider login changes. Role definitions are in `role.toml`; GitHub child teams are listed under the parent's `github.children`, not in the child. Protected role constants remain in `src/config/roleIds.ts`.

Someone new to the organization gets an invitation by email and has no access until they accept it.

### Add or remove a registry admin

Add their user ID to `config/roles/registry-admins/members.toml`, or remove it. The registry checks the `registry-admins` team each time an admin signs in, and admin tokens that were already issued last up to 5 minutes.

### Get an @modelcontextprotocol.io account

Maintainers, SDK maintainers and working group members can have one, and sign in to it with GitHub. Add these fields to your user TOML file and add your ID to `config/roles/workspace-sso/members.toml`:

```toml
githubUserId = 12345678
firstName = "Your"
lastName = "Name"
googleEmailPrefix = "yourname"
```

After the deploy, enter your new address on the Google sign-in page and it sends you to GitHub. If you already have an account, add `githubUserId` and membership in `workspace-sso` to use GitHub sign-in. Workspace admins keep their passwords. See [GitHub sign-in for Google Workspace](#github-sign-in-for-google-workspace).

### Create a repository

Create a directory under [`config/resources/github/repositories/`](config/resources/github/repositories/). Its name is the GitHub repository name. Use lowercase names with hyphens. Experimental extensions use `experimental-ext-*`. The existing central review and approval process applies.

For example, to propose `experimental-ext-example`, add two files in that directory.

`resource.toml` tells Pulumi to create and manage the repository.

```toml
description = "Experimental MCP extension for Example."
topics = ["mcp"]
```

`access.toml` lists the direct team grants. Use [role directory names](config/roles/), even when the GitHub team slug differs. For example, `registry-maintainers` resolves to the `registry-wg` team.

```toml
[roles]
core-maintainers = "admin"
moderators = "maintain"
```

- Choose `pull`, `triage`, `push`, `maintain` or `admin`. A managed repository needs at least one direct admin team.
- In `resource.toml`, only `description` is required. Optional fields are `visibility` (defaults to `public`), `homepage`, `topics` and `template` (creation only, subject to the [deploy App permissions](#deploy-app)). Defaults and lifecycle settings stay in [TypeScript](src/config/repoAccess.ts).
- Run `npm run check` and inspect the PR preview before merging.

### Change access to an existing repository

Edit its `access.toml`. An empty `[roles]` table explicitly grants no teams direct access. Organization roles still apply. A directory with only `access.toml` manages collaborators on an existing repository and leaves its settings alone.

Keep the directory name and management mode stable. Adding `resource.toml` to an existing entry requires an explicit import. Removing it can archive a repository, and renaming a directory can revoke grants or create a replacement. Coordinate adoption, transfer, rename or retirement with the core maintainers in a separate lifecycle change. See [the Pulumi lifecycle notes](src/config/repoAccess.ts) before changing state. A repository archived by hand stays archived.

## How GitHub access works

People get access through teams. These rules explain most of what you'll see:

- **Core and lead maintainers are admins of every repository**, through an organization role.
- **A child team gets everything its parent has.** SDK teams are under `sdk-maintainers`, which is under `steering-committee`, so they get its `triage` on `modelcontextprotocol`, `.github`, `inspector` and `quickstart-resources`, `pull` on `maintainer-docs`, and `push` on `docs`.
- **Working and interest groups inherit nothing from `steering-committee`.** A group has its own grants and those of its group parent.
- **Some teams must not have a parent**, so that they can't inherit access. Comments in [`config/roles/`](config/roles/) mark them.
- **On `servers`, grant teams one by one.** Don't give it to `steering-committee`, because that would reach every SDK team.
- **Grant repository permissions to teams**, even for one person. For access limited to one repository, create a GitHub role with no parent or child teams and list the person in its `members.toml`. See [voting-contributors](config/roles/voting-contributors/).

`npm run validate` rejects a grant that is lower than what the team already has, a `pull` or `triage` grant that repeats it, and a team listed twice. Repeating `push` or higher is allowed, because CODEOWNERS only accepts teams with their own write access.

### Working group leads

Use the [working group charters](https://modelcontextprotocol.io/community/working-groups/overview) to identify leads. A GitHub `-wg-leads` team inherits its parent's access. To record leadership without changing access, include only existing group members and check whether the leads team has any direct grants. When someone leaves a working group, remove them from the leads team too, or they will retain inherited access.

### Contributor ladder

The [contributor ladder](https://modelcontextprotocol.io/community/contributor-ladder) defines project roles. Access here comes from teams, so a rank on the ladder doesn't grant anything by itself.

| Ladder role               | Access here                                                                                                                         |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Contributor               | None.                                                                                                                               |
| Member                    | `members` team: `push` on `modelcontextprotocol`, `triage` on `docs`, `.github`, `inspector`, `quickstart-resources` and `servers`. |
| Maintainer                | Their own team, such as an SDK team or `docs-maintainers`. The general `maintainers` team has `push` on `modelcontextprotocol`.     |
| Core maintainer           | Admin of every repository.                                                                                                          |
| Lead maintainer           | Admin of every repository.                                                                                                          |
| Community moderator       | `moderators` team: `maintain` on most community repositories. Discord moderator role.                                               |
| WG lead or IG facilitator | `wg-ig-facilitators` on Discord. Some working groups also have a `*-wg-leads` team with `admin` on the group's repository.          |

Members need `push` on `modelcontextprotocol` because it only accepts pull requests from people with write access. Their `triage` is granted per repository, because the organization-wide triage role would also cover private ones.

Some teams are outside the ladder: `security-managers`, `security-team`, `workspace-sso`, the `*-auth` and `conformance-auth` code owner teams, the `*-collaborators` teams, `auth-contributors`, `access-maintainers`, `registry-admins`, `csharp-sdk-admin`, `conformance-admins`, `csharp-sdk-triagers`, `cve-triagers`, `security-room-admins` and `voting-contributors`.

## Discord

The deploy gives people the Discord roles of their groups, if their entry in [`config/users/`](config/users/) has a Discord ID. Membership also follows GitHub parent teams and `discordImplies`. For example, `infrastructure-wg-observers` gets the Infrastructure WG Discord role without joining the GitHub team.

A refresh corrects Discord roles too, so don't run `make refresh` or `pulumi preview --refresh` only to look.

### Channels

Create a directory under [`config/resources/discord/channels/`](config/resources/discord/channels/) with two files. Use a lowercase directory name such as `general`. The directory is a label only. Pulumi identifies a channel by its `id` or, for a new channel, its `name`.

In `resource.toml`, set `id` to adopt an existing channel. Omit `name` to keep its current name.

```toml
id = "1234567890123456789"
type = "text"
rateLimitPerUser = 5
```

To create a channel, omit `id` and provide a name. Adopt it by ID before renaming it to avoid creating a second channel.

```toml
name = "sdk-help"
type = "forum"
requireTag = true
availableTags = [{ name = "typescript" }, { name = "python" }, { name = "answered", moderated = true }]
defaultSortOrder = "latest_activity"
```

In `access.toml`, use role IDs from [`config/roles/`](config/roles/) that have a `[discord]` section. For example, use `registry-maintainers` even though its GitHub team is `registry-wg`. Discord-only roles work too. The special key `"@everyone"` targets all server members. An empty `[roles]` table declares no managed overwrites.

```toml
[roles."@everyone"]
deny = ["SEND_MESSAGES"]
allow = ["CREATE_PUBLIC_THREADS", "SEND_MESSAGES_IN_THREADS"]

[roles.moderators]
allow = ["SEND_MESSAGES"]
```

- Only the settings you declare are managed. `name` is required for a new channel and optional for an adopted one.
- Changes made by hand to a declared setting are reverted by the next deploy.
- Channels are never deleted. Removing an entry, or changing its `id` or `type`, leaves the old channel on Discord.
- `position` is used only when the channel is created. Reorder channels in Discord.
- `npm run check` rejects invalid settings. It warns about channel names with uppercase letters or spaces, and about `requireTag` on an adopted channel with no `availableTags`. The deploy fails if that channel has no tags on Discord.
- Changes appear in Discord's audit log as `modelcontextprotocol/access deploy`.

### Thread-only channels

`forum` and `media` channels are always thread-only. Discord can't convert a text channel into one, so declaring `type: 'forum'` on a text channel's `id` fails the deploy.

To make a text channel thread-only, adopt it and follow [the access rules for `#general`](config/resources/discord/channels/general/access.toml).

- For `"@everyone"`, deny `SEND_MESSAGES` and allow `CREATE_PUBLIC_THREADS` and `SEND_MESSAGES_IN_THREADS`.
- For each role that may still post in the channel itself, allow `SEND_MESSAGES`. `#general` does this for moderators and community managers.

### Permission overwrites

Only permissions listed in [`discordPermissions.ts`](src/config/discordPermissions.ts) can be used.

Only the listed permissions are managed. Other permissions, and overwrites for other roles or members, stay as they are. Removing a permission clears it on the next deploy. Administrators bypass overwrites. Removing a whole channel directory leaves its overwrites in Discord. To revoke external auditor membership, edit [the audit role’s members](config/roles/security-audit-2026/members.toml).

### What the bot needs

- **Manage Channels** in the server, and **View Channel** on private channels you adopt.
- **Manage Roles** to write overwrites. It can only allow or deny permissions that it has itself.
- The Community feature on the server, to create forum and media channels.

## Security room sign-in

[securityroom.modelcontextprotocol.io](https://securityroom.modelcontextprotocol.io) is behind Cloudflare Access, which signs people in with GitHub. [`accessPolicies.ts`](src/config/accessPolicies.ts) lists the roles that may sign in. Only that policy is managed here. The application's domain, identity providers and session settings are set in Cloudflare.

### Give someone access

Add their user ID to `config/roles/security-team/members.toml`. That role grants no repository access.

To let in another team, add its role to the policy in `accessPolicies.ts`.

Cloudflare only counts direct members of a team. Someone in `python-sdk` doesn't match a rule for its parent, `sdk-maintainers`. That's why the security leads of the SDKs are added to `security-team` directly.

If Cloudflare turned someone away before they had access, they need to revoke **Cloudflare Access** in their GitHub settings (**Applications**, then **Authorized OAuth Apps**) and sign in again. Until then, Cloudflare uses the team list from their earlier sign-in.

### Replace the Cloudflare token

In the **MCP Domain Account** on Cloudflare, create a token with only **Account > Access: Apps and Policies > Edit**. Save it as `CLOUDFLARE_ROLE_MANAGEMENT_TOKEN` in the `production` environment, and use it for nothing else. The deploy stops if it's missing.

## GitHub sign-in for Google Workspace

People sign in to their `@modelcontextprotocol.io` account with GitHub. Cloudflare Access is the SAML identity provider.

### Enable someone

In a reviewed pull request, change their entry in [`config/users/`](config/users/):

1. Confirm their numeric GitHub ID with them and set `githubUserId`. CI checks every recorded GitHub ID against its configured login.
2. Add their user ID to `config/roles/workspace-sso/members.toml`. They also need a role that gives them a Workspace account.

The deploy moves their account into the `/Model Context Protocol/GitHub SSO` organizational unit, including accounts marked `existingGWSUser`. If an admin moves it out by hand, the next deploy moves it back. A refresh does too. Removing the role returns the account to the unit it came from.

If a person has multiple GitHub accounts, keep a separate roster entry and numeric ID for each login. Put the Workspace email prefix and the SSO role on the one entry the person uses to sign in. The other entries retain their own GitHub roles. For example, `localden` signs in to `den@modelcontextprotocol.io`; `dend` has its own GitHub ID and team memberships. To switch sign-in accounts, move the Workspace identity and SSO role together in one reviewed change and check the Google group memberships in the preview.

> [!CAUTION]
> Keep Workspace admin accounts out of this unit.

### Configure Google

Use a modern SAML profile and keep legacy SSO off.

1. Create the profile with the Cloudflare Access SSO URL, entity ID and signing certificate.
2. Set `cloudflare:googleSamlEntityId` and `cloudflare:googleSamlAcsUrl` together, with the values from that profile. If neither is set, the application uses placeholders that can't sign anyone in.
3. Have a Workspace admin assign the profile to the GitHub SSO unit. To roll back, remove the assignment.
4. Check that post-SSO verification applies to the unit, 2-Step Verification is enforced, and every user is enrolled.

The Cloudflare token that edits Access applications can change which Workspace identity Cloudflare signs, so treat it as sensitive.

### Remove someone

1. Suspend the Workspace account, reset its sign-in cookies, and revoke OAuth grants and app passwords where they apply.
2. Revoke their Cloudflare Access sessions.
3. Remove the user ID from `config/roles/workspace-sso/members.toml` and deploy.

The Access application and policy sessions last one hour. Cloudflare can reuse stored GitHub membership until the global session ends, so check that setting. Google manages its own sessions.

## Package publishing

[`packageAccess.ts`](src/config/packageAccess.ts) records who should be able to publish to npm and PyPI. A maintainer applies the changes by hand, because neither registry lets automation do it: npm asks for an interactive 2FA challenge for every access change, and PyPI has no API for it.

npm can still be read automatically. The [drift workflow](.github/workflows/package-drift.yml) compares it with the config every week and on demand. It needs `NPM_READ_TOKEN`, a read-only npm token with organization read access, and skips the check without it. Keep that token read-only, because npm tokens that can write expire after 90 days at most.

npm organization members come from the `npm` field in [`config/users/`](config/users/).

### Change npm access

1. Merge the change to `packageAccess.ts` or `config/users/`.
2. Run `NPM_TOKEN=<read-only token> npm run check-package-drift`. It prints the `npm` commands that would fix the differences.
3. Read them, especially the removals.
4. As an npm organization owner, log in with `npm login` and run the commands in one session. At the first 2FA prompt, choose **Don't ask again for 5 minutes**. With `sleep 2` between commands, about 80 fit in that time.
5. Run the check again. It should find no differences.

### Change PyPI access

- **Add a maintainer:** under **Manage project > Collaborators**, invite them by PyPI username. They have no access until they accept the email. Then record them in `packageAccess.ts` and in the `pypi` field of `config/users/`.
- **Add a trusted publisher:** under **Manage project > Publishing**, add the GitHub repository and workflow. Prefer this to API tokens.

## Deployment, secrets and keys

Every merge to `main` runs the [Deploy workflow](.github/workflows/deploy.yml). You can also start it by hand on `main`.

### Deploy from your machine

You need the [Pulumi CLI](https://www.pulumi.com/docs/iac/download-install/), the [Google Cloud SDK](https://cloud.google.com/sdk/docs/install), and access to the GCP project and its bucket.

1. Run `gcloud auth application-default login`.
2. Get `passphrase.prod.txt` from the maintainers.
3. Set `GITHUB_TOKEN` to a token with the permissions of the [deploy App](#deploy-app). The organization rejects classic personal access tokens.
4. Set the `discord:*`, `githubBillingEmail` and `cloudflare:roleManagementToken` config values the way [`deploy.yml`](.github/workflows/deploy.yml) does. **Without the Discord and Cloudflare values, `make up` deletes what they manage.**
5. Run `make preview`, then `make up`.

A refresh isn't read-only. `make refresh` and `pulumi preview --refresh` can change Discord roles and move Google Workspace accounts.

### Credential-free PR preview

The [PR Preview workflow](.github/workflows/pr-preview.yml) runs the actual Pulumi program
using SDK mocks, each revision's non-secret production configuration, and fake credentials.
Dependency installation runs in separate networked containers without Actions tokens; graph
recording and comparison run offline.
It compares the desired resources from the base commit and proposed merge commit and publishes
the difference in the job summary. A separate [comment workflow](.github/workflows/preview-comment.yml)
from the default branch posts bounded summary counts to the PR without executing proposed code.
Neither workflow uses production state or provider credentials. Fork PRs are supported.

The graph is advisory: it captures resource registrations, resolved inputs, effective providers,
parent and alias metadata, dependency information and stack outputs, not provider behavior or live
drift. The base evaluator is used once available on main; bootstrap uses the proposed evaluator.
Dynamic provider implementation changes are excluded from graph counts, and program, stack config,
dependency and evaluator changes are flagged for separate review. A malicious PR can fabricate
results; this is not an authorization check. Comments describe specific revisions and can become
stale when main advances. Discord role ID lists are compared as sets.

To compare local snapshots, run `node scripts/resource-graph.cjs /tmp/graph.json` after installing
dependencies in each checkout, using the same recorder for both. Run
`node scripts/resource-graph-diff.cjs BASE.json PROPOSED.json --expect-no-changes` for a migration
that must preserve the desired graph. Do not supply real credentials.

The existing live preview and deployment workflows are unchanged. No preview or production
secrets need to be added for the credential-free preview.

### Environments and secrets

Secrets belong to a GitHub environment (**Settings > Environments**). Don't store them at repository level, where every branch can read them.

| Environment  | Used by                                                         | Branches       |
| ------------ | --------------------------------------------------------------- | -------------- |
| `production` | [`deploy.yml`](.github/workflows/deploy.yml)                    | `main` only    |
| `preview`    | [`preview.yml`](.github/workflows/preview.yml) on pull requests | No restriction |

Pull requests run on `refs/pull/<number>/merge`, so `preview` can't be limited to `main`. Anyone who can push a branch can use what's in it.

| Name                               | What it is                                                          |
| ---------------------------------- | ------------------------------------------------------------------- |
| `DEPLOY_APP_CLIENT_ID` (variable)  | Client ID of the environment's GitHub App                           |
| `DEPLOY_APP_PRIVATE_KEY`           | Private key of that App                                             |
| `GCP_PROD_SERVICE_ACCOUNT_KEY`     | Service account key for the Pulumi state in Google Cloud Storage    |
| `PULUMI_PROD_PASSPHRASE`           | Passphrase that decrypts the Pulumi secrets. It can't be recovered. |
| `ORG_BILLING_EMAIL`                | Billing email of the GitHub organization                            |
| `DISCORD_BOT_TOKEN`                | Token of the Discord bot                                            |
| `DISCORD_GUILD_ID`                 | ID of the Discord server                                            |
| `CLOUDFLARE_ROLE_MANAGEMENT_TOKEN` | [Cloudflare Access token](#replace-the-cloudflare-token)            |

All of them are set in `production`. The deploy stops before changing anything if a secret is missing.

`preview` has only its own App's two values, so the Pulumi preview is skipped on pull requests. To turn it on, first add required reviewers to `preview`, then the other secrets. It fails if only some of them are there.

### Deploy App

The deploy signs in to GitHub as the `mcp-access-deploy` App, which is installed on all repositories. Each run gets a token that expires after an hour and is revoked when the job ends.

| Scope        | Permission                | Access         |
| ------------ | ------------------------- | -------------- |
| Repository   | Administration            | Read and write |
| Repository   | Metadata                  | Read           |
| Repository   | Pages                     | Read           |
| Organization | Administration            | Read and write |
| Organization | Members                   | Read and write |
| Organization | Custom organization roles | Read           |

The App has no access to repository contents on purpose. Because of that, repositories with `resource.toml` may show the same merge settings as changed on every deploy, and creating a repository from a `template` doesn't work.

**Its private key is as powerful as an organization admin.** Keep it in `production` and nowhere else. `preview` uses a separate App with only **Metadata: read** and **Custom organization roles: read**.

To replace the key, generate a new one in the App settings and run this. Then delete the old key and the local file.

```bash
gh secret set DEPLOY_APP_PRIVATE_KEY --env production -R modelcontextprotocol/access < key.pem
```
