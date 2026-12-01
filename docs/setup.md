# First-time setup

These steps were done once, when the project was set up.

## 1. Service account

```bash
# Create the project and enable the APIs
gcloud projects create mcp-access-prod
gcloud config set project mcp-access-prod
gcloud services enable storage.googleapis.com
gcloud services enable admin.googleapis.com
gcloud services enable groupssettings.googleapis.com

# Create the service account
gcloud iam service-accounts create pulumi-svc \
  --display-name="MCP Access Management Service Account" \
  --description="Service account for Pulumi state and Google Workspace management"

# Let it manage the Pulumi state
gcloud projects add-iam-policy-binding mcp-access-prod \
  --member="serviceAccount:pulumi-svc@mcp-access-prod.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

# Create a key
gcloud iam service-accounts keys create sa-key.json \
  --iam-account=pulumi-svc@mcp-access-prod.iam.gserviceaccount.com

# Create the bucket for the Pulumi state
gsutil mb gs://mcp-access-prod-pulumi-state
```

In the Google Workspace Admin console, open **Account > Admin roles**. Choose **Groups Admin**, or a custom role that can read, create, update and delete groups and read and update their members. Click **Assign service accounts** and add `pulumi-svc@mcp-access-prod.iam.gserviceaccount.com`.

## 2. Pulumi stack

```bash
pulumi login gs://mcp-access-prod-pulumi-state

export PULUMI_CONFIG_PASSPHRASE_FILE=passphrase.prod.txt
pulumi stack init prod

pulumi config set --secret googleworkspace:credentials "$(cat sa-key.json)"
```

## 3. GitHub secrets

Add the values listed in [Environments and secrets](deployment.md#environments-and-secrets) to the `production` environment. `GCP_PROD_SERVICE_ACCOUNT_KEY` is the content of `sa-key.json`, and `PULUMI_PROD_PASSPHRASE` is the passphrase from step 2. Delete `sa-key.json` afterwards.
