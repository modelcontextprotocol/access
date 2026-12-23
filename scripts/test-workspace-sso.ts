import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { test } from 'node:test';
import jsonata from 'jsonata';
import { ROLE_IDS } from '../src/config/roleIds';
import type { Member } from '../src/config/utils';
import {
  buildNameIdTransform,
  getWorkspaceSsoTable,
  googleSamlProfile,
  SAML_ATTRIBUTE_TRANSFORM,
  UNMAPPED_NAME_ID,
} from '../src/config/workspaceSso';
import {
  buildServiceAccountAssertion,
  moveUserToOrgUnit,
  restoreUserOrgUnit,
} from '../src/config/workspaceUserOrgUnit';

const pilot: Member = {
  github: 'octo',
  githubUserId: 42,
  firstName: 'Octo',
  lastName: 'Cat',
  googleEmailPrefix: 'octo',
  memberOf: [ROLE_IDS.WORKSPACE_SSO, ROLE_IDS.GO_SDK],
};
const email = 'octo@modelcontextprotocol.io';
// Shape of the input Cloudflare passes to the NameID transform, captured from a live assertion.
const identity = {
  id: 42,
  name: 'Octo Cat',
  email: 'octo@example.com',
  groups: [{ id: 1, name: 'modelcontextprotocol', teams: [{ name: 'maintainers' }] }],
};

test('the pilot team requires a GitHub identity and a current provisioning role', () => {
  assert.deepEqual(getWorkspaceSsoTable([pilot, { ...pilot, memberOf: [] }]), { 42: email });
  for (const change of [
    { github: undefined },
    { githubUserId: undefined },
    { githubUserId: -1 },
    { googleEmailPrefix: 'x@evil.com' },
    { googleEmailPrefix: undefined },
    { firstName: undefined },
    { existingGWSUser: true, memberOf: [ROLE_IDS.WORKSPACE_SSO] },
    { skipGoogleUserProvisioning: true },
  ])
    assert.throws(() => getWorkspaceSsoTable([{ ...pilot, ...change }]));
  assert.throws(() => getWorkspaceSsoTable([pilot, { ...pilot, googleEmailPrefix: 'cat' }]));
});

test('a matching email does not give a second GitHub login access to a mailbox', async () => {
  const secondary: Member = { github: 'octo-work', githubUserId: 84, memberOf: [ROLE_IDS.GO_SDK] };
  const transform = jsonata(buildNameIdTransform(getWorkspaceSsoTable([pilot, secondary])));
  const claims = { ...identity, email };
  assert.equal(await transform.evaluate({ ...claims, id: pilot.githubUserId }), email);
  assert.equal(
    await transform.evaluate({ ...claims, id: secondary.githubUserId }),
    UNMAPPED_NAME_ID
  );
});

const alternate: Member = {
  github: 'octo-personal',
  githubUserId: 84,
  memberOf: [ROLE_IDS.WORKSPACE_SSO],
};
const owner: Member = { ...pilot, additionalSsoGithubUserId: alternate.githubUserId };

test('both explicitly enrolled logins can sign in to the same mailbox', async () => {
  const table = getWorkspaceSsoTable([alternate, owner]);
  assert.deepEqual(table, { 42: email, 84: email });
  const transform = jsonata(buildNameIdTransform(table));
  assert.equal(await transform.evaluate(identity), email);
  assert.equal(await transform.evaluate({ ...identity, id: alternate.githubUserId }), email);
  assert.equal(await transform.evaluate({ ...identity, id: 85, email }), UNMAPPED_NAME_ID);
});

test('an additional login requires an eligible owner and both SSO memberships', () => {
  assert.throws(() => getWorkspaceSsoTable([owner]), /both be in workspace-sso/);
  assert.throws(() => getWorkspaceSsoTable([owner, { ...alternate, memberOf: [] }]));
  assert.throws(() => getWorkspaceSsoTable([{ ...owner, memberOf: [ROLE_IDS.GO_SDK] }, alternate]));
  assert.throws(() =>
    getWorkspaceSsoTable([{ ...owner, memberOf: alternate.memberOf }, alternate])
  );
  assert.throws(() => getWorkspaceSsoTable([owner, { ...alternate, github: undefined }]));
  assert.throws(() => getWorkspaceSsoTable([pilot, alternate]));
});

test('an additional login cannot have a mailbox or be shared between owners', () => {
  assert.throws(() => getWorkspaceSsoTable([{ ...pilot, additionalSsoGithubUserId: 42 }]));
  assert.throws(() => getWorkspaceSsoTable([owner, { ...alternate, googleEmailPrefix: 'cat' }]));
  const other = { ...owner, github: 'other', githubUserId: 21, googleEmailPrefix: 'other' };
  assert.throws(() => getWorkspaceSsoTable([owner, other, alternate]), /multiple mailboxes/);
});

test('NameID uses the numeric ID and org', async () => {
  const transform = jsonata(buildNameIdTransform({ 42: email }));
  for (const id of [42, '42']) assert.equal(await transform.evaluate({ ...identity, id }), email);
  for (const change of [
    { id: 43 },
    { id: undefined },
    { id: [42] },
    { id: '__proto__' },
    { groups: undefined },
    { groups: [{ name: 'other' }] },
  ])
    assert.equal(await transform.evaluate({ ...identity, ...change }), UNMAPPED_NAME_ID);
  assert.equal(await jsonata(buildNameIdTransform({})).evaluate(identity), UNMAPPED_NAME_ID);
});

test('Google requires both profile values after inert bootstrap', () => {
  const issuer = 'https://accounts.google.com/samlrp/metadata?rpid=example';
  const acs = 'https://accounts.google.com/samlrp/example/acs';
  assert.deepEqual(googleSamlProfile(), {
    spEntityId: 'https://access.invalid/sp',
    consumerServiceUrl: 'https://access.invalid/acs',
  });
  assert.deepEqual(googleSamlProfile(issuer, acs), { spEntityId: issuer, consumerServiceUrl: acs });
  for (const id of [undefined, '', 'google.com', 'google.com/a/example.org'])
    assert.throws(() => googleSamlProfile(id, acs));
  for (const url of [
    undefined,
    'https://accounts.google.com/a/example.org/acs',
    'https://www.google.com/a/example.org/acs',
  ])
    assert.throws(() => googleSamlProfile(issuer, url));
});

test('the attribute transform sends one constant attribute', async () => {
  assert.deepEqual(
    { ...(await jsonata(SAML_ATTRIBUTE_TRANSFORM).evaluate(identity)) },
    {
      source: 'cloudflare-access',
    }
  );
});

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const credentials = JSON.stringify({
  client_email: 'svc@example.iam.gserviceaccount.com',
  private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }),
});
const SSO_OU = '/Model Context Protocol/GitHub SSO';
const MCP_OU = '/Model Context Protocol';

/** Stand-in for Google: one account in `orgUnitPath`, or no account when undefined. */
function fakeDirectory(orgUnitPath: string | undefined) {
  const state = { orgUnitPath, patches: [] as string[] };
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    if (new URL(String(url)).hostname === 'oauth2.googleapis.com') {
      return new Response(JSON.stringify({ access_token: 'token' }));
    }
    assert.match(String(url), /\/users\/octo%40modelcontextprotocol\.io/);
    assert.equal(new Headers(init?.headers).get('Authorization'), 'Bearer token');
    if (state.orgUnitPath === undefined) return new Response('{}', { status: 404 });
    if (init?.method === 'PATCH') {
      state.orgUnitPath = JSON.parse(String(init.body)).orgUnitPath;
      state.patches.push(state.orgUnitPath!);
    }
    return new Response(JSON.stringify({ orgUnitPath: state.orgUnitPath }));
  }) as typeof fetch;
  return state;
}

test('the service account assertion is signed and scoped to user management', () => {
  const assertion = buildServiceAccountAssertion(JSON.parse(credentials), 1000);
  const [header, claims, signature] = assertion.split('.');
  assert.ok(
    createVerify('RSA-SHA256')
      .update(`${header}.${claims}`)
      .verify(publicKey, Buffer.from(signature, 'base64url'))
  );
  assert.deepEqual(JSON.parse(Buffer.from(claims, 'base64url').toString()), {
    iss: 'svc@example.iam.gserviceaccount.com',
    scope: 'https://www.googleapis.com/auth/admin.directory.user',
    aud: 'https://oauth2.googleapis.com/token',
    iat: 1000,
    exp: 1600,
  });
});

test('adding the role moves the account in and remembers where it was', async () => {
  const directory = fakeDirectory('/Elsewhere');
  assert.equal(await moveUserToOrgUnit(credentials, email, SSO_OU, MCP_OU), '/Elsewhere');
  assert.deepEqual(directory.patches, [SSO_OU]);

  // Already in the OU (moved by hand before): nothing to do, restore to the fallback later
  const adopted = fakeDirectory(SSO_OU);
  assert.equal(await moveUserToOrgUnit(credentials, email, SSO_OU, MCP_OU), MCP_OU);
  assert.deepEqual(adopted.patches, []);

  fakeDirectory(undefined);
  await assert.rejects(moveUserToOrgUnit(credentials, email, SSO_OU, MCP_OU));
});

test('removing the role moves the account back unless an admin already moved it', async () => {
  const directory = fakeDirectory(SSO_OU);
  await restoreUserOrgUnit(credentials, email, SSO_OU, '/Elsewhere');
  assert.deepEqual(directory.patches, ['/Elsewhere']);

  for (const current of ['/Moved By Admin', undefined]) {
    const untouched = fakeDirectory(current);
    await restoreUserOrgUnit(credentials, email, SSO_OU, MCP_OU);
    assert.deepEqual(untouched.patches, []);
  }
});

test('errors never repeat the credentials', async () => {
  fakeDirectory(MCP_OU);
  const secret = 'not-json-private-key-material';
  await assert.rejects(moveUserToOrgUnit(secret, email, SSO_OU, MCP_OU), (error: Error) => {
    assert.equal(error.message, 'googleworkspace:credentials is not a service account key');
    return true;
  });
});
