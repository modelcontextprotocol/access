# MCP access

This repository decides who has access to what in the MCP project: GitHub, Google Workspace, Discord and Cloudflare. Access is described in TypeScript, reviewed in pull requests, and applied with [Pulumi](https://www.pulumi.com/) when a change merges to `main`.

## Where things are

| To change                            | Edit                                                           |
| ------------------------------------ | -------------------------------------------------------------- |
| Who is in which group                | [`src/config/users.ts`](src/config/users.ts)                   |
| Which groups exist                   | [`src/config/roles.ts`](src/config/roles.ts)                   |
| Who can access a repository          | [`src/config/repoAccess.ts`](src/config/repoAccess.ts)         |
| Organization-wide GitHub roles       | [`src/config/orgRoles.ts`](src/config/orgRoles.ts)             |
| GitHub organization settings         | [`src/config/orgSettings.ts`](src/config/orgSettings.ts)       |
| Discord channels                     | [`src/config/channels.ts`](src/config/channels.ts)             |
| Who can sign in to the security room | [`src/config/accessPolicies.ts`](src/config/accessPolicies.ts) |
| Who publishes to npm and PyPI        | [`src/config/packageAccess.ts`](src/config/packageAccess.ts)   |

npm and PyPI are the exception to automatic deploys. Their expected access is recorded here, but a person applies it. See [Package publishing](docs/packages.md).

## Make a change

1. Edit the config and run `npm run check`.
2. Open a pull request. A core maintainer has to approve it.
3. Merge it. The [Deploy workflow](.github/workflows/deploy.yml) applies it, usually within 10 to 20 minutes.

Manual changes to anything managed here are usually undone by the next deploy.

## Common tasks

### Add someone to a group

Add the group's role to their `memberOf` in [`users.ts`](src/config/users.ts). If they aren't listed yet, add an entry in alphabetical order:

```ts
{
  github: 'their-username',
  discord: '123456789012345678', // optional, their Discord user ID
  memberOf: [ROLE_IDS.TYPESCRIPT_SDK],
},
```

Someone new to the organization gets an invitation by email and has no access until they accept it.

### Get an @modelcontextprotocol.io account

Maintainers, SDK maintainers and working group members can have one, and sign in to it with GitHub. Add these fields to your entry in [`users.ts`](src/config/users.ts), and add the sign-in role to your `memberOf`:

```ts
githubUserId: 12345678, // the "id" at https://api.github.com/users/your-username
firstName: 'Your',
lastName: 'Name',
googleEmailPrefix: 'yourname', // yourname@modelcontextprotocol.io
memberOf: [/* your roles, */ ROLE_IDS.WORKSPACE_SSO],
```

After the deploy, enter your new address on the Google sign-in page and it sends you to GitHub. If you already have an account with a password, add `githubUserId` and `ROLE_IDS.WORKSPACE_SSO` to switch. Workspace admins keep their passwords. See [GitHub sign-in for Google Workspace](docs/workspace-sso.md).

### Create a repository

Organization members can't create repositories directly. Add an entry with `settings` to [`repoAccess.ts`](src/config/repoAccess.ts):

```ts
{
  repository: 'ext-example',
  settings: {
    description: 'MCP Extension for Example. Maintained by the Example Working Group.',
  },
  teams: [
    { team: 'core-maintainers', permission: 'admin' },
    { team: 'moderators', permission: 'maintain' },
    { team: 'example-wg', permission: 'admin' },
  ],
},
```

- Use lowercase names with hyphens. Extensions start with `ext-`, or `experimental-ext-` while they're experimental.
- At least one team or person needs `admin`.
- Removing the entry archives the repository. Only an organization owner can delete it.
- Entries without `settings` are for repositories that already existed, and only their access is managed. To manage one fully, run `pulumi import` before you add `settings`, or the deploy fails.
- Don't rename an entry in place, because that archives the old repository and creates a new one. [`repoAccess.ts`](src/config/repoAccess.ts) has the steps.
- A repository that was archived by hand stays archived.

## How GitHub access works

People get access through teams. These rules explain most of what you'll see:

- **Core and lead maintainers are admins of every repository**, through an organization role.
- **A child team gets everything its parent has.** SDK teams are under `sdk-maintainers`, which is under `steering-committee`, so they get its `triage` on `modelcontextprotocol`, `.github`, `inspector` and `quickstart-resources`, `pull` on `maintainer-docs`, and `push` on the archived `docs`.
- **Working and interest groups inherit nothing from `steering-committee`.** A group has its own grants and those of its group parent. `working-groups` and `interest-groups` have `push` on the archived `docs`.
- **Some teams must not have a parent**, so that they can't inherit access. Comments in [`roles.ts`](src/config/roles.ts) mark them.
- **`servers` lists its teams one by one.** It has no `steering-committee` grant, because that would reach every SDK team.
- **`security-ig` has an old `admin` grant on `docs`.** No other repository grants it access.
- **Grants to one person** (`users` in `repoAccess.ts`) are exceptions. Prefer a team.

`npm run validate` rejects a grant that is lower than what the team already has, a `pull` or `triage` grant that repeats it, and a team listed twice. Repeating `push` or higher is allowed, because CODEOWNERS only accepts teams with their own write access.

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

Some teams are outside the ladder: `security-managers`, `security-team`, `workspace-sso`, the `*-auth` and `conformance-auth` code owner teams, the `*-collaborators` teams, `auth-contributors`, `access-maintainers` and `csharp-sdk-admin`.

## Guides

- [Discord channels](docs/discord.md)
- [Security room sign-in (Cloudflare Access)](docs/cloudflare-access.md)
- [GitHub sign-in for Google Workspace](docs/workspace-sso.md)
- [Package publishing (npm and PyPI)](docs/packages.md)
- [Deployment, secrets and keys](docs/deployment.md)
- [First-time setup](docs/setup.md)
