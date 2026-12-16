/**
 * Role ID constants for type-safe role references.
 * Using constants prevents typos and enables autocomplete.
 */
export const ROLE_IDS = {
  // ===================
  // Organization Structure
  // ===================
  STEERING_COMMITTEE: 'steering-committee',
  CORE_MAINTAINERS: 'core-maintainers',
  LEAD_MAINTAINERS: 'lead-maintainers',
  MEMBERS: 'members', // Contributor ladder Member tier
  MODERATORS: 'moderators',
  SECURITY_MANAGERS: 'security-managers', // GitHub (org security_manager role) and the security@ email group
  SECURITY_TEAM: 'security-team', // GitHub only (MCP Security Team; Cloudflare Access to securityroom.modelcontextprotocol.io)
  WORKSPACE_SSO: 'workspace-sso',
  ADMINISTRATORS: 'administrators', // Discord only
  COMMUNITY_MANAGERS: 'community-managers', // Discord only
  RELEASE_MANAGERS: 'release-managers', // Discord only
  SECURITY_AUDIT_2026: 'security-audit-2026', // Discord only (external auditors)

  // ===================
  // Maintainer Groups
  // ===================
  MAINTAINERS: 'maintainers',
  ACCESS_MAINTAINERS: 'access-maintainers', // GitHub only (push on access)
  CONFORMANCE_ADMINS: 'conformance-admins', // GitHub only
  CONFORMANCE_AUTH: 'conformance-auth', // GitHub only (CODEOWNERS)
  DOCS_MAINTAINERS: 'docs-maintainers',
  INSPECTOR_MAINTAINERS: 'inspector-maintainers',
  MCPB_MAINTAINERS: 'mcpb-maintainers',
  REFERENCE_SERVERS_MAINTAINERS: 'reference-servers-maintainers',
  REGISTRY_MAINTAINERS: 'registry-maintainers',
  REGISTRY_COLLABORATORS: 'registry-collaborators', // GitHub only
  REGISTRY_ADMINS: 'registry-admins', // GitHub only (admin sign-in to the registry)
  SECURITY_ROOM_ADMINS: 'security-room-admins', // GitHub only
  USE_MCP_MAINTAINERS: 'use-mcp-maintainers',
  VOTING_CONTRIBUTORS: 'voting-contributors', // GitHub only

  // ===================
  // SDK Maintainers
  // ===================
  SDK_MAINTAINERS: 'sdk-maintainers',
  CSHARP_SDK: 'csharp-sdk',
  CSHARP_SDK_LEADS: 'csharp-sdk-leads',
  CSHARP_SDK_ADMIN: 'csharp-sdk-admin',
  CSHARP_SDK_TRIAGERS: 'csharp-sdk-triagers', // GitHub only
  GO_SDK: 'go-sdk',
  GO_SDK_LEADS: 'go-sdk-leads',
  JAVA_SDK: 'java-sdk',
  JAVA_SDK_LEADS: 'java-sdk-leads',
  KOTLIN_SDK: 'kotlin-sdk',
  KOTLIN_SDK_LEADS: 'kotlin-sdk-leads',
  MCP_APPS_SDK: 'mcp-apps-sdk',
  PHP_SDK: 'php-sdk',
  PHP_SDK_LEADS: 'php-sdk-leads',
  PYTHON_SDK: 'python-sdk',
  PYTHON_SDK_LEADS: 'python-sdk-leads',
  PYTHON_SDK_AUTH: 'python-sdk-auth', // GitHub only (CODEOWNERS)
  RUBY_SDK: 'ruby-sdk',
  RUBY_SDK_LEADS: 'ruby-sdk-leads',
  RUST_SDK: 'rust-sdk',
  RUST_SDK_LEADS: 'rust-sdk-leads',
  SWIFT_SDK: 'swift-sdk',
  TYPESCRIPT_SDK: 'typescript-sdk',
  TYPESCRIPT_SDK_LEADS: 'typescript-sdk-leads',
  TYPESCRIPT_SDK_AUTH: 'typescript-sdk-auth', // GitHub only (CODEOWNERS)
  TYPESCRIPT_SDK_COLLABORATORS: 'typescript-sdk-collaborators', // GitHub only

  // ===================
  // Working Groups
  // ===================
  WORKING_GROUPS: 'working-groups',
  AUTH_MAINTAINERS: 'auth-maintainers',
  AUTH_CONTRIBUTORS: 'auth-contributors', // GitHub only (write on ext-auth)
  AUTH_TOOL_SCOPES_WG: 'auth-wg-tool-scopes',
  AUTH_FINE_GRAINED_AUTHZ_WG: 'auth-wg-fine-grained-authz',
  TRANSPORT_WG: 'transport-wg',
  TRANSPORT_WG_LEADS: 'transport-wg-leads',
  TASKS_EVENTS_WG: 'tasks-events-wg',
  TASKS_EVENTS_WG_LEADS: 'tasks-events-wg-leads',
  MCP_APPS_WG: 'mcp-apps-wg',
  MCP_APPS_WG_LEADS: 'mcp-apps-wg-leads',
  SERVER_CARD_WG: 'server-card-wg',
  SERVER_CARD_WG_LEADS: 'server-card-wg-leads',
  INTERCEPTORS_WG: 'interceptors-wg',
  INTERCEPTORS_WG_LEADS: 'interceptors-wg-leads',
  PROGRESSIVE_DISCLOSURE_WG_LEADS: 'progressive-disclosure-wg-leads',
  VARIANTS_COLLABORATORS: 'variants-collaborators', // GitHub only (push on experimental-ext-variants)
  FILE_UPLOADS_WG: 'file-uploads-wg',
  FILE_UPLOADS_WG_LEADS: 'file-uploads-wg-leads',
  SKILLS_OVER_MCP_WG: 'skills-over-mcp-wg',
  SKILLS_OVER_MCP_WG_LEADS: 'skills-over-mcp-wg-leads',
  FILESYSTEMS_WG: 'filesystems-wg',
  FILESYSTEMS_WG_LEADS: 'filesystems-wg-leads',
  CORE_PRIMITIVE_WG: 'core-primitive-wg',
  CORE_PRIMITIVES_WG_LEADS: 'core-primitives-wg-leads',
  INFRASTRUCTURE_WG: 'infrastructure-wg',
  INFRASTRUCTURE_WG_LEADS: 'infrastructure-wg-leads',
  INSPECTOR_V2_WG_LEADS: 'inspector-v2-wg-leads',
  GOVERNANCE_WG: 'governance-wg',
  GOVERNANCE_WG_LEADS: 'governance-wg-leads',
  REGISTRY_WG_LEADS: 'registry-wg-leads',
  SDK_WG: 'sdk-wg',

  // ===================
  // Interest Groups
  // ===================
  INTEREST_GROUPS: 'interest-groups',
  AGENTS_IG: 'agents-ig',
  AGENTS_IG_LEADS: 'agents-ig-leads',
  AUTH_IG: 'auth-ig',
  AUTH_IG_LEADS: 'auth-ig-leads',
  CLIENT_IMPLEMENTOR_IG: 'client-implementor-ig',
  ENTERPRISE_MANAGED_AUTHORIZATION_IG: 'enterprise-managed-authorization-ig',
  FINANCIAL_SERVICES_IG: 'financial-services-ig',
  FINANCIAL_SERVICES_IG_LEADS: 'financial-services-ig-leads',
  GATEWAYS_IG: 'gateways-ig',
  PRIMITIVE_GROUPING_IG: 'primitive-grouping-ig',
  SECURITY_IG: 'security-ig',
  SECURITY_IG_LEADS: 'security-ig-leads',
  TOOL_ANNOTATIONS_IG: 'tool-annotations-ig',
  TOOL_ANNOTATIONS_IG_LEADS: 'tool-annotations-ig-leads',

  // ===================
  // WG/IG Facilitators (Discord only)
  // ===================
  WG_IG_FACILITATORS: 'wg-ig-facilitators',

  // ===================
  // Service Accounts (GWS user only, no platform roles)
  // ===================
  SERVICE_ACCOUNTS: 'service-accounts',

  // ===================
  // Email Groups (Google only)
  // ===================
  ANTITRUST: 'antitrust',
  APPEALS: 'appeals',
  CATCH_ALL: 'catch-all',
} as const;

export type RoleId = (typeof ROLE_IDS)[keyof typeof ROLE_IDS];

/**
 * Helper to check if a string is a valid RoleId at runtime.
 */
export function isValidRoleId(id: string): id is RoleId {
  return Object.values(ROLE_IDS).includes(id as RoleId);
}
