# Deployment, secrets and keys

Every merge to `main` runs the [Deploy workflow](../.github/workflows/deploy.yml). You can also start it by hand on `main`.

## Deploy from your machine

You need the [Pulumi CLI](https://www.pulumi.com/docs/iac/download-install/), the [Google Cloud SDK](https://cloud.google.com/sdk/docs/install), and access to the GCP project and its bucket.

1. Run `gcloud auth application-default login`.
2. Get `passphrase.prod.txt` from the maintainers.
3. Set `GITHUB_TOKEN` to a token with the permissions of the [deploy App](#deploy-app). The organization rejects classic personal access tokens.
4. Set the `discord:*`, `githubBillingEmail` and `cloudflare:roleManagementToken` config values the way [`deploy.yml`](../.github/workflows/deploy.yml) does. **Without the Discord and Cloudflare values, `make up` deletes what they manage.**
5. Run `make preview`, then `make up`.

A refresh isn't read-only. `make refresh` and `pulumi preview --refresh` can change Discord roles and move Google Workspace accounts.

## Environments and secrets

Secrets belong to a GitHub environment (**Settings > Environments**). Don't store them at repository level, where every branch can read them.

| Environment  | Used by                                                            | Branches       |
| ------------ | ------------------------------------------------------------------ | -------------- |
| `production` | [`deploy.yml`](../.github/workflows/deploy.yml)                    | `main` only    |
| `preview`    | [`preview.yml`](../.github/workflows/preview.yml) on pull requests | No restriction |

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
| `CLOUDFLARE_ROLE_MANAGEMENT_TOKEN` | [Cloudflare Access token](cloudflare-access.md#one-time-setup)      |

All of them are set in `production`. The deploy stops before changing anything if a secret is missing.

`preview` has only its own App's two values, so the Pulumi preview is skipped on pull requests. To turn it on, first add required reviewers to `preview`, then the other secrets. It fails if only some of them are there.

## Deploy App

The deploy signs in to GitHub as the `mcp-access-deploy` App, which is installed on all repositories. Each run gets a token that expires after an hour and is revoked when the job ends.

| Scope        | Permission                | Access         |
| ------------ | ------------------------- | -------------- |
| Repository   | Administration            | Read and write |
| Repository   | Metadata                  | Read           |
| Repository   | Pages                     | Read           |
| Organization | Administration            | Read and write |
| Organization | Members                   | Read and write |
| Organization | Custom organization roles | Read           |

The App has no access to repository contents on purpose. Because of that, repositories with `settings` may show the same merge settings as changed on every deploy, and creating a repository from a `template` doesn't work.

**Its private key is as powerful as an organization admin.** Keep it in `production` and nowhere else. `preview` uses a separate App with only **Metadata: read** and **Custom organization roles: read**.

To replace the key, generate a new one in the App settings and run this. Then delete the old key and the local file.

```bash
gh secret set DEPLOY_APP_PRIVATE_KEY --env production -R modelcontextprotocol/access < key.pem
```
