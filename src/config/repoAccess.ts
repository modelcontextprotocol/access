import { loadRepositories } from './repositories';
import { ROLES } from './roles';

export type RepositoryPermission = 'pull' | 'triage' | 'push' | 'maintain' | 'admin';

/**
 * Settings for a repository that Pulumi creates and owns. Declaring this on an
 * entry makes the deploy create the repository (if it does not exist yet) and
 * keep these fields in sync afterwards. Removing the entry ARCHIVES the
 * repository rather than deleting it (archiveOnDestroy); actual deletion stays
 * a manual org-owner action.
 */
export interface RepositorySettings {
  /** Shown on the repository page and in the org listing. Required. */
  description: string;
  /** Defaults to 'public'. */
  visibility?: 'public' | 'private';
  homepage?: string;
  topics?: readonly string[];
  /** Create from a template repository in the org (applied at creation only). */
  template?: string;
}

export interface RepositoryAccess {
  repository: string;
  /**
   * Declare to have Pulumi create and own the repository. Omit for repositories
   * that pre-date this config (access-only). Adding `settings` to a repository
   * that already exists does not adopt it: the deploy fails with a
   * name-already-exists error. Adopt it with `pulumi import` first. The
   * `repository` key of a managed entry is also the Pulumi resource name, so
   * renaming it in place archives the old repository and creates a new one.
   * To rename an access-only entry after its repository was renamed on GitHub,
   * deploy `retainOnDelete: true` on its collaborators resource, then change the
   * key, then drop the option. Otherwise deleting the old resource follows
   * GitHub's redirect and removes the repository's access. These steps
   * don't cover managed entries.
   */
  settings?: RepositorySettings;
  teams: Array<{
    team: string; // Team slug
    permission: RepositoryPermission;
  }>;
}

/**
 * Baseline applied to every repository Pulumi creates. Mirrors how the org's
 * existing extension repositories (ext-*, experimental-ext-*) are configured;
 * per-repo fields come from RepositorySettings. Security features (Dependabot,
 * secret scanning, ...) come from orgSettings.ts "*EnabledForNewRepositories"
 * and are not repeated here.
 */
export const REPOSITORY_DEFAULTS = {
  hasIssues: true,
  hasProjects: false,
  hasWiki: false,
  hasDiscussions: false,
  allowSquashMerge: true,
  allowMergeCommit: false,
  allowRebaseMerge: false,
  allowUpdateBranch: true,
  deleteBranchOnMerge: true,
  squashMergeCommitTitle: 'PR_TITLE',
  squashMergeCommitMessage: 'PR_BODY',
  vulnerabilityAlerts: true,
  autoInit: true,
  licenseTemplate: 'apache-2.0',
  // Removing a managed entry archives the repository instead of deleting it.
  archiveOnDestroy: true,
} as const;

// Keep the adapter's input shape and logical resource names stable.
export const REPOSITORY_ACCESS: RepositoryAccess[] = loadRepositories(ROLES);

// GitHub Projects V2 permissions are NOT managed by Pulumi - no support yet
// See: https://github.com/pulumi/pulumi-github/issues/1006
