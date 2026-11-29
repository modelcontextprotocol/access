// Repository configuration
// Each entry lists all teams and users that should have access to a repository
// and their permission level. There are two kinds of entries:
//
// - Access-only: the repository pre-dates this config. Pulumi manages only its
//   collaborators; the repository itself is untouched.
// - Managed: the entry has `settings`. Pulumi creates the repository (if it does
//   not exist yet), keeps those settings in sync, and then manages its
//   collaborators — so a new repository and its access land in one deploy.
//
// To create a new repository (e.g. for a working group), add a managed entry.
// See README.md "Creating a new repository".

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
   * To rename, do three things in order: rename the repository on GitHub,
   * rename the resources in state with `pulumi state rename`
   * (`repository-<old>` to `repository-<new>`, and `repo-<old>` to
   * `repo-<new>`), then change the key.
   */
  settings?: RepositorySettings;
  teams?: Array<{
    team: string; // Team slug
    permission: RepositoryPermission;
  }>;
  users?: Array<{
    username: string; // GitHub username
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

export const REPOSITORY_ACCESS: RepositoryAccess[] = [
  {
    repository: 'docs',
    teams: [
      { team: 'auth-maintainers', permission: 'push' },
      { team: 'core-maintainers', permission: 'maintain' },
      { team: 'csharp-sdk', permission: 'push' },
      { team: 'docs-maintainers', permission: 'push' },
      { team: 'go-sdk', permission: 'push' },
      { team: 'ig-financial-services', permission: 'push' },
      { team: 'interest-groups', permission: 'push' },
      { team: 'java-sdk', permission: 'push' },
      { team: 'kotlin-sdk', permission: 'push' },
      { team: 'members', permission: 'triage' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'php-sdk', permission: 'push' },
      { team: 'python-sdk', permission: 'push' },
      { team: 'python-sdk-auth', permission: 'push' },
      { team: 'registry-wg', permission: 'push' },
      { team: 'ruby-sdk', permission: 'push' },
      { team: 'rust-sdk', permission: 'push' },
      { team: 'sdk-maintainers', permission: 'push' },
      { team: 'security-ig', permission: 'admin' },
      { team: 'steering-committee', permission: 'push' },
      { team: 'swift-sdk', permission: 'push' },
      { team: 'transport-wg', permission: 'push' },
      { team: 'typescript-sdk', permission: 'push' },
      { team: 'typescript-sdk-auth', permission: 'push' },
      { team: 'working-groups', permission: 'push' },
    ],
  },
  {
    repository: '.github',
    teams: [
      { team: 'auth-maintainers', permission: 'triage' },
      { team: 'core-maintainers', permission: 'maintain' },
      { team: 'csharp-sdk', permission: 'triage' },
      { team: 'docs-maintainers', permission: 'triage' },
      { team: 'go-sdk', permission: 'triage' },
      { team: 'ig-financial-services', permission: 'triage' },
      { team: 'interest-groups', permission: 'triage' },
      { team: 'java-sdk', permission: 'triage' },
      { team: 'kotlin-sdk', permission: 'triage' },
      { team: 'members', permission: 'triage' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'php-sdk', permission: 'triage' },
      { team: 'python-sdk', permission: 'triage' },
      { team: 'python-sdk-auth', permission: 'triage' },
      { team: 'registry-wg', permission: 'triage' },
      { team: 'ruby-sdk', permission: 'triage' },
      { team: 'rust-sdk', permission: 'triage' },
      { team: 'sdk-maintainers', permission: 'triage' },
      { team: 'security-ig', permission: 'admin' },
      { team: 'steering-committee', permission: 'triage' },
      { team: 'swift-sdk', permission: 'triage' },
      { team: 'transport-wg', permission: 'triage' },
      { team: 'typescript-sdk', permission: 'triage' },
      { team: 'typescript-sdk-auth', permission: 'triage' },
      { team: 'working-groups', permission: 'triage' },
    ],
  },
  {
    repository: 'inspector',
    teams: [
      { team: 'inspector-maintainers', permission: 'admin' },
      { team: 'auth-maintainers', permission: 'triage' },
      { team: 'core-maintainers', permission: 'maintain' },
      { team: 'csharp-sdk', permission: 'triage' },
      { team: 'go-sdk', permission: 'triage' },
      { team: 'java-sdk', permission: 'triage' },
      { team: 'kotlin-sdk', permission: 'triage' },
      { team: 'members', permission: 'triage' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'php-sdk', permission: 'triage' },
      { team: 'python-sdk', permission: 'triage' },
      { team: 'python-sdk-auth', permission: 'triage' },
      { team: 'registry-wg', permission: 'triage' },
      { team: 'ruby-sdk', permission: 'triage' },
      { team: 'rust-sdk', permission: 'triage' },
      { team: 'sdk-maintainers', permission: 'triage' },
      { team: 'security-ig', permission: 'admin' },
      { team: 'steering-committee', permission: 'triage' },
      { team: 'swift-sdk', permission: 'triage' },
      { team: 'transport-wg', permission: 'triage' },
      { team: 'typescript-sdk', permission: 'triage' },
      { team: 'typescript-sdk-auth', permission: 'triage' },
    ],
  },
  {
    repository: 'conformance',
    teams: [{ team: 'conformance-auth', permission: 'push' }],
    users: [{ username: 'felixweinberger', permission: 'admin' }],
  },
  {
    repository: 'modelcontextprotocol',
    teams: [
      { team: 'auth-maintainers', permission: 'push' },
      { team: 'core-maintainers', permission: 'maintain' },
      { team: 'csharp-sdk', permission: 'triage' },
      { team: 'docs-maintainers', permission: 'push' },
      { team: 'go-sdk', permission: 'triage' },
      { team: 'ig-financial-services', permission: 'triage' },
      { team: 'interest-groups', permission: 'triage' },
      { team: 'java-sdk', permission: 'triage' },
      { team: 'kotlin-sdk', permission: 'triage' },
      { team: 'maintainers', permission: 'push' },
      { team: 'members', permission: 'push' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'php-sdk', permission: 'triage' },
      { team: 'python-sdk', permission: 'triage' },
      { team: 'python-sdk-auth', permission: 'triage' },
      { team: 'registry-wg', permission: 'triage' },
      { team: 'ruby-sdk', permission: 'triage' },
      { team: 'rust-sdk', permission: 'triage' },
      { team: 'sdk-maintainers', permission: 'triage' },
      { team: 'security-ig', permission: 'admin' },
      { team: 'steering-committee', permission: 'triage' },
      { team: 'swift-sdk', permission: 'triage' },
      { team: 'transport-wg', permission: 'triage' },
      { team: 'typescript-sdk', permission: 'triage' },
      { team: 'typescript-sdk-auth', permission: 'triage' },
      { team: 'working-groups', permission: 'triage' },
    ],
  },
  {
    repository: 'quickstart-resources',
    teams: [
      { team: 'auth-maintainers', permission: 'triage' },
      { team: 'core-maintainers', permission: 'maintain' },
      { team: 'csharp-sdk', permission: 'triage' },
      { team: 'docs-maintainers', permission: 'push' },
      { team: 'go-sdk', permission: 'triage' },
      { team: 'ig-financial-services', permission: 'triage' },
      { team: 'interest-groups', permission: 'triage' },
      { team: 'java-sdk', permission: 'triage' },
      { team: 'kotlin-sdk', permission: 'triage' },
      { team: 'members', permission: 'triage' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'php-sdk', permission: 'triage' },
      { team: 'python-sdk', permission: 'triage' },
      { team: 'python-sdk-auth', permission: 'triage' },
      { team: 'registry-wg', permission: 'triage' },
      { team: 'ruby-sdk', permission: 'triage' },
      { team: 'rust-sdk', permission: 'triage' },
      { team: 'sdk-maintainers', permission: 'triage' },
      { team: 'security-ig', permission: 'admin' },
      { team: 'steering-committee', permission: 'triage' },
      { team: 'swift-sdk', permission: 'triage' },
      { team: 'transport-wg', permission: 'triage' },
      { team: 'typescript-sdk', permission: 'triage' },
      { team: 'typescript-sdk-auth', permission: 'triage' },
      { team: 'working-groups', permission: 'triage' },
    ],
  },
  {
    repository: 'servers',
    // No steering-committee grant: child teams would inherit it, so it would reach
    // every WG and IG member. Write access comes from the owning team.
    teams: [
      { team: 'reference-servers-maintainers', permission: 'admin' },
      { team: 'auth-maintainers', permission: 'triage' },
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'csharp-sdk', permission: 'triage' },
      { team: 'docs-maintainers', permission: 'triage' },
      { team: 'go-sdk', permission: 'triage' },
      { team: 'java-sdk', permission: 'triage' },
      { team: 'kotlin-sdk', permission: 'triage' },
      { team: 'members', permission: 'triage' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'php-sdk', permission: 'triage' },
      { team: 'python-sdk', permission: 'triage' },
      { team: 'python-sdk-auth', permission: 'triage' },
      { team: 'registry-wg', permission: 'triage' },
      { team: 'ruby-sdk', permission: 'triage' },
      { team: 'rust-sdk', permission: 'triage' },
      { team: 'sdk-maintainers', permission: 'triage' },
      { team: 'security-ig', permission: 'admin' },
      { team: 'swift-sdk', permission: 'triage' },
      { team: 'transport-wg', permission: 'triage' },
      { team: 'typescript-sdk', permission: 'triage' },
      { team: 'typescript-sdk-auth', permission: 'triage' },
    ],
  },
  {
    repository: 'csharp-sdk',
    teams: [
      { team: 'csharp-sdk-admin', permission: 'admin' },
      { team: 'csharp-sdk', permission: 'maintain' },
    ],
    users: [{ username: 'PederHP', permission: 'triage' }],
  },
  {
    repository: 'go-sdk',
    teams: [{ team: 'go-sdk', permission: 'admin' }],
  },
  {
    repository: 'java-sdk',
    teams: [{ team: 'java-sdk', permission: 'admin' }],
  },
  {
    repository: 'kotlin-sdk',
    teams: [{ team: 'kotlin-sdk', permission: 'admin' }],
  },
  {
    repository: 'php-sdk',
    teams: [{ team: 'php-sdk', permission: 'admin' }],
  },
  {
    repository: 'php-sdk-schema',
    settings: {
      description:
        'Schema component of the official PHP SDK for Model Context Protocol. Maintained in collaboration with The PHP Foundation.',
    },
    teams: [{ team: 'php-sdk', permission: 'admin' }],
  },
  {
    repository: 'php-sdk-client',
    settings: {
      description:
        'Client component of the official PHP SDK for Model Context Protocol. Maintained in collaboration with The PHP Foundation.',
    },
    teams: [{ team: 'php-sdk', permission: 'admin' }],
  },
  {
    repository: 'php-sdk-server',
    settings: {
      description:
        'Server component of the official PHP SDK for Model Context Protocol. Maintained in collaboration with The PHP Foundation.',
    },
    teams: [{ team: 'php-sdk', permission: 'admin' }],
  },
  {
    repository: 'python-sdk',
    teams: [
      { team: 'python-sdk', permission: 'admin' },
      { team: 'python-sdk-auth', permission: 'admin' },
    ],
    users: [
      { username: 'ddworken', permission: 'admin' },
      { username: 'OctavianGuzu', permission: 'admin' },
    ],
  },
  {
    repository: 'ruby-sdk',
    teams: [{ team: 'ruby-sdk', permission: 'admin' }],
  },
  {
    repository: 'rust-sdk',
    teams: [{ team: 'rust-sdk', permission: 'admin' }],
  },
  {
    repository: 'swift-sdk',
    teams: [{ team: 'swift-sdk', permission: 'admin' }],
  },
  {
    repository: 'typescript-sdk',
    teams: [
      { team: 'typescript-sdk', permission: 'admin' },
      { team: 'typescript-sdk-auth', permission: 'admin' },
      { team: 'typescript-sdk-collaborators', permission: 'push' },
    ],
    users: [
      { username: 'ddworken', permission: 'admin' },
      { username: 'OctavianGuzu', permission: 'admin' },
    ],
  },
  {
    repository: 'create-python-server',
    teams: [
      { team: 'python-sdk', permission: 'admin' },
      { team: 'python-sdk-auth', permission: 'admin' },
    ],
  },
  {
    repository: 'create-typescript-server',
    teams: [
      { team: 'typescript-sdk', permission: 'admin' },
      { team: 'typescript-sdk-auth', permission: 'admin' },
    ],
  },
  {
    repository: 'registry',
    teams: [
      { team: 'registry-wg', permission: 'admin' },
      { team: 'registry-collaborators', permission: 'push' },
    ],
  },
  {
    repository: 'static',
    teams: [{ team: 'registry-wg', permission: 'push' }],
  },
  {
    repository: 'core-primitives-wg',
    settings: {
      description: 'Coordination and proposals for the MCP Core Primitives Working Group.',
    },
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'core-primitive-wg', permission: 'admin' },
    ],
  },
  {
    repository: 'financial-services-interest-group',
    teams: [{ team: 'ig-financial-services', permission: 'admin' }],
    users: [
      { username: 'aniabot', permission: 'pull' },
      { username: 'imfing', permission: 'triage' },
      { username: 'KengoA', permission: 'triage' },
      { username: 'nitsanh', permission: 'pull' },
    ],
  },
  {
    repository: 'ext-auth',
    teams: [
      { team: 'auth-maintainers', permission: 'admin' },
      { team: 'auth-contributors', permission: 'push' },
    ],
  },
  {
    repository: 'ext-apps',
    teams: [
      { team: 'core-maintainers', permission: 'push' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'mcp-apps-wg', permission: 'push' },
      { team: 'mcp-apps-sdk', permission: 'admin' },
    ],
    users: [
      { username: 'ststrong', permission: 'admin' },
      { username: 'martinalong', permission: 'push' },
      { username: 'conorkel', permission: 'admin' },
      { username: 'alexi-openai', permission: 'admin' },
    ],
  },
  {
    repository: 'use-mcp',
    teams: [
      { team: 'core-maintainers', permission: 'push' },
      { team: 'moderators', permission: 'maintain' },
    ],
    users: [{ username: 'geelen', permission: 'admin' }],
  },
  {
    repository: 'example-remote-client',
    teams: [
      { team: 'core-maintainers', permission: 'push' },
      { team: 'moderators', permission: 'maintain' },
    ],
    users: [
      { username: 'geelen', permission: 'push' },
      { username: 'markyfyi', permission: 'push' },
      { username: 'jerryhong1', permission: 'push' },
    ],
  },
  {
    repository: 'example-remote-server',
    teams: [
      { team: 'core-maintainers', permission: 'push' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'mcp-apps-wg', permission: 'push' },
      { team: 'mcp-apps-sdk', permission: 'admin' },
    ],
  },
  {
    repository: 'experimental-ext-grouping',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'primitive-grouping-ig', permission: 'admin' },
    ],
  },
  {
    repository: 'ext-skills',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'push' },
      { team: 'skills-over-mcp-wg', permission: 'push' },
      { team: 'skills-over-mcp-wg-leads', permission: 'admin' },
    ],
  },
  {
    repository: 'experimental-ext-tool-annotations',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'triage' },
      { team: 'tool-annotations-ig', permission: 'admin' },
    ],
  },
  {
    repository: 'experimental-ext-triggers-events',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'tasks-events-wg', permission: 'push' },
      { team: 'tasks-events-wg-leads', permission: 'admin' },
    ],
  },
  {
    repository: 'experimental-ext-interceptors',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'triage' },
      { team: 'interceptors-wg', permission: 'admin' },
    ],
  },
  {
    repository: 'ext-tasks',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'tasks-events-wg', permission: 'push' },
      { team: 'tasks-events-wg-leads', permission: 'admin' },
    ],
  },
  {
    repository: 'experimental-ext-filesystems',
    settings: {
      description:
        'Experimental MCP extension for filesystem operations on Resources. Maintained by the Filesystems Working Group.',
    },
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'filesystems-wg', permission: 'push' },
      { team: 'filesystems-wg-leads', permission: 'admin' },
    ],
  },
  {
    repository: 'experimental-ext-file-uploads',
    settings: {
      description:
        'Experimental MCP extension for uploading files to tools over MCP. Maintained by the File Uploads Working Group.',
    },
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'file-uploads-wg', permission: 'admin' },
    ],
  },
  {
    repository: 'governance-wg',
    settings: {
      description:
        'Governance documentation and working materials for the MCP Governance Working Group.',
    },
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
      { team: 'governance-wg', permission: 'admin' },
    ],
  },
  {
    repository: 'maintainer-docs',
    teams: [
      { team: 'lead-maintainers', permission: 'maintain' },
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'steering-committee', permission: 'maintain' },
      { team: 'maintainers', permission: 'pull' },
    ],
    users: [{ username: 'sambhav', permission: 'admin' }],
  },
  {
    repository: 'community-moderators',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'moderators', permission: 'maintain' },
    ],
  },
  {
    repository: 'access',
    teams: [
      { team: 'infrastructure-wg', permission: 'admin' },
      { team: 'maintainers', permission: 'triage' },
      { team: 'sdk-maintainers', permission: 'triage' },
    ],
    users: [
      { username: 'felixweinberger', permission: 'admin' },
      { username: 'maxisbey', permission: 'admin' },
    ],
  },
  {
    repository: 'security-room',
    users: [{ username: 'maxisbey', permission: 'admin' }],
  },
  {
    repository: 'voting',
    teams: [
      { team: 'core-maintainers', permission: 'admin' },
      { team: 'infrastructure-wg', permission: 'admin' },
    ],
    users: [{ username: 'PederHP', permission: 'push' }],
  },
  {
    repository: 'mcp-spec-tpm',
    teams: [{ team: 'infrastructure-wg', permission: 'admin' }],
  },
];

// GitHub Projects V2 permissions are NOT managed by Pulumi - no support yet
// See: https://github.com/pulumi/pulumi-github/issues/1006
