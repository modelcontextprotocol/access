import assert from 'node:assert/strict';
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
