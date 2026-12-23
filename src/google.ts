import * as crypto from 'crypto';
import * as pulumi from '@pulumi/pulumi';
import * as gworkspace from '@pulumi/googleworkspace';
import * as random from '@pulumi/random';
import { ROLES, type Role, buildRoleLookup } from './config/roles';
import { MEMBERS } from './config/users';
import type { RoleId } from './config/roleIds';
import { isProvisionedGoogleUser, resolveGoogleMemberEmail } from './config/utils';
import { getWorkspaceSsoTable } from './config/workspaceSso';
import {
  getUserOrgUnitPath,
  moveUserToOrgUnit,
  restoreUserOrgUnit,
} from './config/workspaceUserOrgUnit';

const roleLookup = buildRoleLookup();
// Groups keyed by Google group name
const groups: Record<string, gworkspace.Group> = {};

// Create Google groups for roles that have Google config
ROLES.forEach((role: Role) => {
  if (!role.google) return;

  groups[role.google.group] = new gworkspace.Group(role.google.group, {
    email: `${role.google.group}@modelcontextprotocol.io`,
    name: role.google.group,
    description: role.description + ' \n(Managed by github.com/modelcontextprotocol/access)',
  });

  new gworkspace.GroupSettings(
    role.google.group,
    {
      email: groups[role.google.group].email,

      // Permit external (non-workspace) members only on groups whose role
      // explicitly opts in via allowExternalMembers in config/roles.ts.
      // Who is actually a member is still governed entirely by config/users.ts;
      // validate-config enforces that every external member's role opts in.
      // This field must stay DECLARED: when omitted, the provider defaults it
      // to false on every `pulumi up`, and Google then silently purges
      // external-email members ~1-2 days later (#133 incident).
      allowExternalMembers: role.google.allowExternalMembers ?? false,

      // Maximise visibility of group. It's visible in GitHub anyway
      whoCanViewMembership: 'ALL_IN_DOMAIN_CAN_VIEW',

      // This specifies who can add/remove members. We want this to only be via this IaC.
      whoCanModerateMembers: 'NONE',
      whoCanLeaveGroup: 'NONE_CAN_LEAVE',
      whoCanJoin: 'INVITED_CAN_JOIN',

      // Email groups allow anyone (including externals) to post
      // Non-email groups are not intended as mailing lists, so use the most restrictive settings
      // whoCanViewGroup is badly named, but actually means 'Permissions to view group messages'. See https://developers.google.com/workspace/admin/groups-settings/v1/reference/groups
      ...(role.google.isEmailGroup
        ? {
            whoCanPostMessage: 'ANYONE_CAN_POST',
            whoCanContactOwner: 'ALL_OWNERS_CAN_CONTACT',
            whoCanViewGroup: 'ALL_MEMBERS_CAN_VIEW',
          }
        : {
            whoCanPostMessage: 'ALL_OWNERS_CAN_POST',
            whoCanContactOwner: 'ALL_OWNERS_CAN_CONTACT',
            whoCanViewGroup: 'ALL_OWNERS_CAN_VIEW',
          }),
    },
    { ignoreChanges: ['isArchived'] }
  );
});

// Create the organizational unit for MCP users
const mcpOrgUnit = new gworkspace.OrgUnit(
  'mcp-org-unit',
  {
    name: 'Model Context Protocol',
    description: 'Model Context Protocol',
    parentOrgUnitPath: '/',
  },
  { ignoreChanges: ['description'] }
);

// Workspace SSO members are moved here by WorkspaceUserOrgUnit below. A Workspace admin
// assigns the Google SAML profile to this OU in the Admin console (not managed here);
// removing that assignment is the rollback.
// See README.md "GitHub sign-in for Google Workspace".
const workspaceSsoOrgUnit = new gworkspace.OrgUnit(
  'workspace-sso-org-unit',
  {
    name: 'GitHub SSO',
    description: 'GitHub sign-in through Cloudflare Access',
    parentOrgUnitPath: mcpOrgUnit.orgUnitPath,
  },
  { ignoreChanges: ['description'] }
);

// Keeps the mailbox in the GitHub SSO OU while it has a sign-in mapping.
// Creating the resource moves the account in and records the OU it came from.
// Deleting the resource moves the account back there. It calls the Directory
// API directly, so it also works for `existingGWSUser` accounts that Pulumi doesn't manage.
interface WorkspaceUserOrgUnitInputs {
  email: string;
  orgUnitPath: string;
  /** Where to restore the account to if it was already in `orgUnitPath` when adopted */
  fallbackOrgUnitPath: string;
  /** Service account key JSON, the same one the googleworkspace provider uses */
  credentials: string;
}

interface WorkspaceUserOrgUnitOutputs extends WorkspaceUserOrgUnitInputs {
  previousOrgUnitPath: string;
}

const workspaceUserOrgUnitProvider: pulumi.dynamic.ResourceProvider = {
  async create(
    inputs: WorkspaceUserOrgUnitInputs
  ): Promise<pulumi.dynamic.CreateResult<WorkspaceUserOrgUnitOutputs>> {
    const previousOrgUnitPath = await moveUserToOrgUnit(
      inputs.credentials,
      inputs.email,
      inputs.orgUnitPath,
      inputs.fallbackOrgUnitPath
    );
    return { id: inputs.email, outs: { ...inputs, previousOrgUnitPath } };
  },

  async read(
    id: string,
    props: WorkspaceUserOrgUnitOutputs
  ): Promise<pulumi.dynamic.ReadResult<WorkspaceUserOrgUnitOutputs>> {
    // Self-heal: inputs don't change when an admin moves the account by hand, so Pulumi
    // would never call update(). Put it back during refresh instead.
    const current = await getUserOrgUnitPath(props.credentials, props.email);
    if (current !== undefined && current !== props.orgUnitPath) {
      await moveUserToOrgUnit(
        props.credentials,
        props.email,
        props.orgUnitPath,
        props.fallbackOrgUnitPath
      );
    }
    return { id, props };
  },

  async update(
    _id: string,
    olds: WorkspaceUserOrgUnitOutputs,
    news: WorkspaceUserOrgUnitInputs
  ): Promise<pulumi.dynamic.UpdateResult<WorkspaceUserOrgUnitOutputs>> {
    await moveUserToOrgUnit(
      news.credentials,
      news.email,
      news.orgUnitPath,
      news.fallbackOrgUnitPath
    );
    return { outs: { ...news, previousOrgUnitPath: olds.previousOrgUnitPath } };
  },

  async delete(_id: string, props: WorkspaceUserOrgUnitOutputs): Promise<void> {
    await restoreUserOrgUnit(
      props.credentials,
      props.email,
      props.orgUnitPath,
      props.previousOrgUnitPath
    );
  },
};

class WorkspaceUserOrgUnit extends pulumi.dynamic.Resource {
  public readonly previousOrgUnitPath!: pulumi.Output<string>;

  constructor(
    name: string,
    args: {
      email: pulumi.Input<string>;
      orgUnitPath: pulumi.Input<string>;
      fallbackOrgUnitPath: pulumi.Input<string>;
      credentials: pulumi.Input<string>;
    },
    opts?: pulumi.CustomResourceOptions
  ) {
    super(
      workspaceUserOrgUnitProvider,
      name,
      { previousOrgUnitPath: undefined, ...args },
      { ...opts, additionalSecretOutputs: ['credentials'] }
    );
  }
}

const workspaceCredentials = new pulumi.Config('googleworkspace').requireSecret('credentials');

// Provision Google Workspace user accounts for members in roles with provisionUser
const provisionedUsersByEmail: Record<string, gworkspace.User> = {};
const newUserPasswords: Record<string, pulumi.Output<string>> = {};
const workspaceSsoEmails = new Set(Object.values(getWorkspaceSsoTable()));

MEMBERS.forEach((member) => {
  if (!isProvisionedGoogleUser(member, roleLookup)) return;

  const primaryEmail = `${member.googleEmailPrefix}@modelcontextprotocol.io`;

  // Existing GWS users are not managed by Pulumi — the GWS provider's import
  // validation rejects empty email types that GWS itself sets on primary/alias
  // emails, and there's no way to fix this at the provider level.
  // Group memberships for these users are created without dependsOn since the
  // user already exists in GWS.
  if (!member.existingGWSUser) {
    // Create new user with random password
    const password = new random.RandomPassword(`gws-pwd-${member.googleEmailPrefix}`, {
      length: 24,
      special: true,
    });
    const hashedPassword = password.result.apply((plaintext: string) =>
      crypto.createHash('sha1').update(plaintext).digest('hex')
    );

    const user = new gworkspace.User(
      `gws-user-${member.googleEmailPrefix}`,
      {
        primaryEmail,
        name: { familyName: member.lastName!, givenName: member.firstName! },
        password: hashedPassword,
        hashFunction: 'SHA-1',
        changePasswordAtNextLogin: true,
        // Only where a new account starts. WorkspaceUserOrgUnit moves Workspace SSO
        // members afterwards; every other move is left to admins.
        orgUnitPath: mcpOrgUnit.orgUnitPath,
      },
      {
        dependsOn: [mcpOrgUnit],
        ignoreChanges: [
          'recoveryEmail',
          'recoveryPhone',
          'password',
          'hashFunction',
          'changePasswordAtNextLogin',
          'orgUnitPath',
          'archived',
          'suspended',
          'isAdmin',
          'includeInGlobalAddressList',
          'ipAllowlist',
          'addresses',
          'aliases',
          'customSchemas',
          'emails',
          'externalIds',
          'ims',
          'keywords',
          'languages',
          'locations',
          'organizations',
          'phones',
          'posixAccounts',
          'relations',
          'sshPublicKeys',
          'websites',
          'name',
        ],
      }
    );
    provisionedUsersByEmail[primaryEmail] = user;

    // Track password for export so an admin can retrieve it
    newUserPasswords[primaryEmail] = password.result;
  }

  if (workspaceSsoEmails.has(primaryEmail)) {
    const provisionedUser = provisionedUsersByEmail[primaryEmail];
    new WorkspaceUserOrgUnit(
      `gws-user-ou-${member.googleEmailPrefix}`,
      {
        email: primaryEmail,
        orgUnitPath: workspaceSsoOrgUnit.orgUnitPath,
        fallbackOrgUnitPath: mcpOrgUnit.orgUnitPath,
        credentials: workspaceCredentials,
      },
      {
        dependsOn: provisionedUser ? [workspaceSsoOrgUnit, provisionedUser] : [workspaceSsoOrgUnit],
      }
    );
  }
});

// Create group memberships for users
MEMBERS.forEach((member) => {
  // Prefer the provisioned GWS email over the personal email for group memberships
  const memberEmail = resolveGoogleMemberEmail(member);
  if (!memberEmail) return;
  const provisionedUser = member.googleEmailPrefix
    ? provisionedUsersByEmail[memberEmail]
    : undefined;

  member.memberOf.forEach((roleId: RoleId) => {
    const role = roleLookup.get(roleId);
    if (!role?.google) return; // Role doesn't have Google config

    new gworkspace.GroupMember(
      `${memberEmail}-${role.google.group}`,
      {
        groupId: groups[role.google.group].id,
        email: memberEmail,
        role: 'MEMBER',
      },
      provisionedUser ? { dependsOn: [provisionedUser] } : undefined
    );
  });
});

export { groups as googleGroups };
// Export initial passwords as secrets so an admin can retrieve them with:
//   pulumi stack output --show-secrets newGWSUserPasswords
export const newGWSUserPasswords = pulumi.secret(newUserPasswords);
